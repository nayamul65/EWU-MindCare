import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { createNotification, getSchedulingRules, logActivity } from "@/lib/activity";
import { validateSlotForStudent } from "@/lib/scheduling";
import { ROLES } from "@/lib/constants";

export async function GET() {
  const user = await requireApiUser([ROLES.COUNSELOR]);
  if (!user || !user.counselorProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const appointments = await prisma.appointment.findMany({
    where: { counselorId: user.counselorProfile.id },
    include: {
      student: {
        include: { user: { select: { fullName: true, email: true } } },
      },
    },
    orderBy: { scheduledStart: "desc" },
  });

  const requestedSlotIds = appointments
    .map((a) => a.rescheduleRequestedSlotId)
    .filter((id): id is string => Boolean(id));

  const requestedSlots = requestedSlotIds.length
    ? await prisma.availabilitySlot.findMany({ where: { id: { in: requestedSlotIds } } })
    : [];
  const slotMap = new Map(requestedSlots.map((s) => [s.id, s]));

  const enriched = appointments.map((a) => ({
    ...a,
    rescheduleRequestedSlot: a.rescheduleRequestedSlotId
      ? slotMap.get(a.rescheduleRequestedSlotId) ?? null
      : null,
  }));

  return NextResponse.json({ appointments: enriched });
}

export async function PATCH(request: Request) {
  const user = await requireApiUser([ROLES.COUNSELOR]);
  if (!user || !user.counselorProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { id, action, reason } = body as {
    id?: string;
    action?: "confirm" | "complete" | "cancel" | "approve_reschedule" | "decline_reschedule";
    reason?: string;
  };

  if (!id || !action) {
    return NextResponse.json({ error: "Appointment ID and action are required" }, { status: 400 });
  }

  const appt = await prisma.appointment.findUnique({
    where: { id },
    include: { student: true },
  });

  if (!appt || appt.counselorId !== user.counselorProfile.id) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  if (action === "confirm") {
    await prisma.$transaction([
      prisma.appointment.update({
        where: { id: appt.id },
        data: { status: "CONFIRMED" },
      }),
      ...(appt.requestId
        ? [
            prisma.counselingRequest.update({
              where: { id: appt.requestId },
              data: { status: "ACCEPTED" },
            }),
          ]
        : []),
    ]);

    await createNotification({
      userId: appt.student.userId,
      title: "Appointment Confirmed",
      message: `${user.fullName} confirmed your appointment.`,
      type: "APPOINTMENT",
      link: "/student/appointments",
    });
  } else if (action === "complete") {
    if (!["CONFIRMED", "PENDING", "RESCHEDULE_REQUESTED"].includes(appt.status)) {
      return NextResponse.json({ error: "Cannot complete this appointment." }, { status: 400 });
    }
    await prisma.$transaction([
      prisma.appointment.update({
        where: { id: appt.id },
        data: { status: "COMPLETED", completedAt: new Date() },
      }),
      ...(appt.requestId
        ? [
            prisma.counselingRequest.update({
              where: { id: appt.requestId },
              data: { status: "CLOSED" },
            }),
          ]
        : []),
    ]);
    await createNotification({
      userId: appt.student.userId,
      title: "Session Marked Completed",
      message: `Your session with ${user.fullName} is complete. You can now leave feedback.`,
      type: "APPOINTMENT",
      link: "/student/reviews",
    });
  } else if (action === "cancel") {
    if (!reason || reason.trim().length < 5) {
      return NextResponse.json({ error: "Please provide a cancellation reason." }, { status: 400 });
    }
    await prisma.$transaction(async (tx) => {
      await tx.appointment.update({
        where: { id: appt.id },
        data: {
          status: "CANCELLED",
          cancellationReason: reason.trim(),
          slotId: null,
        },
      });
      if (appt.slotId) {
        await tx.availabilitySlot.update({
          where: { id: appt.slotId },
          data: { isBooked: false },
        });
      }
      if (appt.requestId) {
        await tx.counselingRequest.update({
          where: { id: appt.requestId },
          data: { status: "CLOSED" },
        });
      }
    });
    await createNotification({
      userId: appt.student.userId,
      title: "Appointment Cancelled",
      message: `${user.fullName} cancelled your session: ${reason.trim()}`,
      type: "APPOINTMENT",
      link: "/student/appointments",
    });
  } else if (action === "approve_reschedule") {
    if (appt.status !== "RESCHEDULE_REQUESTED" || !appt.rescheduleRequestedSlotId) {
      return NextResponse.json({ error: "No pending reschedule request found." }, { status: 400 });
    }
    const rules = await getSchedulingRules();
    const requestedSlotId = appt.rescheduleRequestedSlotId;

    const result = await prisma.$transaction(async (tx) => {
      const validation = await validateSlotForStudent({
        tx,
        studentId: appt.studentId,
        counselorId: appt.counselorId,
        slotId: requestedSlotId,
        mode: appt.mode,
        rules,
        excludeAppointmentId: appt.id,
        checkAcceptingNew: false,
      });
      if (!validation.ok) {
        return { error: validation.error, status: validation.status };
      }

      const claimed = await tx.availabilitySlot.updateMany({
        where: { id: validation.slot.id, isBooked: false, isActive: true },
        data: { isBooked: true },
      });
      if (claimed.count === 0) {
        return { error: "The requested new slot is no longer available.", status: 409 as const };
      }

      if (appt.slotId) {
        await tx.availabilitySlot.update({
          where: { id: appt.slotId },
          data: { isBooked: false },
        });
      }

      await tx.appointment.update({
        where: { id: appt.id },
        data: {
          slotId: validation.slot.id,
          scheduledStart: validation.slot.startTime,
          scheduledEnd: validation.slot.endTime,
          status: "CONFIRMED",
          rescheduleRequestedSlotId: null,
          rescheduleReason: null,
        },
      });

      return { ok: true as const };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    await createNotification({
      userId: appt.student.userId,
      title: "Reschedule Approved",
      message: `${user.fullName} approved your reschedule request.`,
      type: "APPOINTMENT",
      link: "/student/appointments",
    });
  } else if (action === "decline_reschedule") {
    await prisma.appointment.update({
      where: { id: appt.id },
      data: {
        status: "CONFIRMED",
        rescheduleRequestedSlotId: null,
        rescheduleReason: reason?.trim() || "Original schedule retained",
      },
    });
    await createNotification({
      userId: appt.student.userId,
      title: "Reschedule Declined",
      message: `${user.fullName} could not move the session; your original time remains active.`,
      type: "APPOINTMENT",
      link: "/student/appointments",
    });
  }

  await logActivity({
    actorId: user.id,
    actorRole: ROLES.COUNSELOR,
    action: `APPOINTMENT_${action.toUpperCase()}`,
    entityType: "Appointment",
    entityId: appt.id,
  });

  return NextResponse.json({ ok: true });
}
