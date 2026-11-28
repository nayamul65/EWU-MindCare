import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { bookAppointmentSchema } from "@/lib/validation";
import { createNotification, getSchedulingRules, logActivity } from "@/lib/activity";
import { ROLES } from "@/lib/constants";

export async function GET() {
  const user = await requireApiUser([ROLES.STUDENT]);
  if (!user || !user.studentProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const appointments = await prisma.appointment.findMany({
    where: { studentId: user.studentProfile.id },
    include: {
      counselor: {
        include: {
          user: { select: { id: true, fullName: true, email: true } },
        },
      },
      review: { select: { id: true, rating: true, comment: true } },
    },
    orderBy: { scheduledStart: "desc" },
  });

  return NextResponse.json({ appointments });
}

export async function POST(request: Request) {
  const user = await requireApiUser([ROLES.STUDENT]);
  if (!user || !user.studentProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = bookAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid appointment request" },
        { status: 400 }
      );
    }

    const { counselorId, slotId, mode, reason } = parsed.data;
    const studentId = user.studentProfile.id;
    const rules = await getSchedulingRules();

    // Check max active bookings limit
    const activeCount = await prisma.appointment.count({
      where: {
        studentId,
        status: { in: ["PENDING", "CONFIRMED", "RESCHEDULE_REQUESTED"] },
      },
    });
    if (activeCount >= rules.maxActiveBookingsPerStudent) {
      return NextResponse.json(
        {
          error: `You currently have ${activeCount} active bookings. The maximum allowed is ${rules.maxActiveBookingsPerStudent}.`,
        },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const slot = await tx.availabilitySlot.findUnique({
        where: { id: slotId },
        include: {
          counselor: { include: { user: true } },
        },
      });

      if (!slot || slot.counselorId !== counselorId) {
        return { error: "Selected time slot does not belong to this counselor.", status: 404 as const };
      }
      if (!slot.isActive || slot.isBooked) {
        return { error: "This time slot is no longer available.", status: 409 as const };
      }
      if (!slot.counselor.user.isActive || !slot.counselor.isAcceptingNew) {
        return { error: "This counselor is not currently accepting new appointments.", status: 400 as const };
      }
      if (slot.mode !== "EITHER" && slot.mode !== mode) {
        return { error: `This slot only supports ${slot.mode.replace("_", " ").toLowerCase()} sessions.`, status: 400 as const };
      }

      const now = new Date();
      const minAllowed = new Date(now.getTime() + rules.minAdvanceBookingHours * 60 * 60 * 1000);
      if (slot.startTime < minAllowed) {
        return {
          error: `Appointments must be booked at least ${rules.minAdvanceBookingHours} hour(s) in advance.`,
          status: 400 as const,
        };
      }

      if (!rules.allowSameDayBooking) {
        const sameDay =
          slot.startTime.getFullYear() === now.getFullYear() &&
          slot.startTime.getMonth() === now.getMonth() &&
          slot.startTime.getDate() === now.getDate();
        if (sameDay) {
          return { error: "Same-day bookings are disabled by administrator scheduling rules.", status: 400 as const };
        }
      }

      // Prevent overlapping bookings for the student
      const overlapping = await tx.appointment.findFirst({
        where: {
          studentId,
          status: { in: ["PENDING", "CONFIRMED", "RESCHEDULE_REQUESTED"] },
          scheduledStart: { lt: slot.endTime },
          scheduledEnd: { gt: slot.startTime },
        },
      });
      if (overlapping) {
        return {
          error: "You already have another active or pending appointment overlapping this time.",
          status: 409 as const,
        };
      }

      // Atomically claim the slot
      const updated = await tx.availabilitySlot.updateMany({
        where: { id: slot.id, isBooked: false, isActive: true },
        data: { isBooked: true },
      });
      if (updated.count === 0) {
        return { error: "This slot was just booked by another student.", status: 409 as const };
      }

      const counselingRequest = await tx.counselingRequest.create({
        data: {
          studentId,
          counselorId,
          isAnonymous: false,
          topic: reason.slice(0, 90),
          urgency: "ROUTINE",
          preferredMode: mode,
          description: reason,
          status: "PENDING",
          requestedSlotId: slot.id,
        },
      });

      const appointment = await tx.appointment.create({
        data: {
          studentId,
          counselorId,
          slotId: slot.id,
          requestId: counselingRequest.id,
          scheduledStart: slot.startTime,
          scheduledEnd: slot.endTime,
          mode,
          status: "PENDING",
          reason,
        },
      });

      return { appointment, counselorUserId: slot.counselor.userId, status: 201 as const };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    await createNotification({
      userId: result.counselorUserId,
      title: "New Appointment Request",
      message: `${user.fullName} requested an appointment for ${result.appointment.scheduledStart.toLocaleDateString()}.`,
      type: "REQUEST",
      link: "/counselor/requests",
    });

    await logActivity({
      actorId: user.id,
      actorRole: ROLES.STUDENT,
      action: "APPOINTMENT_REQUESTED",
      entityType: "Appointment",
      entityId: result.appointment.id,
    });

    return NextResponse.json({ appointment: result.appointment }, { status: 201 });
  } catch (error) {
    console.error("Book appointment error:", error);
    return NextResponse.json({ error: "Unable to submit booking request." }, { status: 500 });
  }
}
