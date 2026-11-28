import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { cancelAppointmentSchema, rescheduleAppointmentSchema } from "@/lib/validation";
import { createNotification, getSchedulingRules, logActivity } from "@/lib/activity";
import { ROLES } from "@/lib/constants";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireApiUser([ROLES.STUDENT]);
  if (!user || !user.studentProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json();
  const action = body.action as string;

  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: { counselor: { include: { user: true } } },
  });

  if (!appointment || appointment.studentId !== user.studentProfile.id) {
    return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
  }

  const rules = await getSchedulingRules();

  if (action === "cancel") {
    const parsed = cancelAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Cancellation reason is required" },
        { status: 400 }
      );
    }

    if (!["PENDING", "CONFIRMED", "RESCHEDULE_REQUESTED"].includes(appointment.status)) {
      return NextResponse.json(
        { error: "This appointment can no longer be cancelled." },
        { status: 400 }
      );
    }

    const cutoffTime = new Date(
      appointment.scheduledStart.getTime() - rules.cancellationCutoffHours * 60 * 60 * 1000
    );
    if (appointment.status === "CONFIRMED" && new Date() > cutoffTime) {
      return NextResponse.json(
        {
          error: `Confirmed appointments must be cancelled at least ${rules.cancellationCutoffHours} hour(s) before the session start time.`,
        },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.appointment.update({
        where: { id: appointment.id },
        data: {
          status: "CANCELLED",
          cancellationReason: parsed.data.reason,
          slotId: null,
        },
      });
      if (appointment.slotId) {
        await tx.availabilitySlot.update({
          where: { id: appointment.slotId },
          data: { isBooked: false },
        });
      }
      if (appointment.requestId) {
        await tx.counselingRequest.update({
          where: { id: appointment.requestId },
          data: { status: "CLOSED" },
        });
      }
    });

    await createNotification({
      userId: appointment.counselor.userId,
      title: "Appointment Cancelled",
      message: `${user.fullName} cancelled their counseling session.`,
      type: "APPOINTMENT",
      link: "/counselor/appointments",
    });

    await logActivity({
      actorId: user.id,
      actorRole: ROLES.STUDENT,
      action: "APPOINTMENT_CANCELLED_BY_STUDENT",
      entityType: "Appointment",
      entityId: appointment.id,
    });

    return NextResponse.json({ ok: true });
  }

  if (action === "reschedule") {
    const parsed = rescheduleAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid reschedule request" },
        { status: 400 }
      );
    }

    if (!["PENDING", "CONFIRMED"].includes(appointment.status)) {
      return NextResponse.json(
        { error: "Only pending or confirmed appointments can be rescheduled." },
        { status: 400 }
      );
    }

    const newSlot = await prisma.availabilitySlot.findUnique({
      where: { id: parsed.data.newSlotId },
    });
    if (
      !newSlot ||
      newSlot.counselorId !== appointment.counselorId ||
      !newSlot.isActive ||
      newSlot.isBooked
    ) {
      return NextResponse.json(
        { error: "Selected new slot is not available for this counselor." },
        { status: 409 }
      );
    }

    await prisma.appointment.update({
      where: { id: appointment.id },
      data: {
        status: "RESCHEDULE_REQUESTED",
        rescheduleRequestedSlotId: newSlot.id,
        rescheduleReason: parsed.data.reason,
      },
    });

    await createNotification({
      userId: appointment.counselor.userId,
      title: "Reschedule Requested",
      message: `${user.fullName} requested to reschedule their session.`,
      type: "APPOINTMENT",
      link: "/counselor/appointments",
    });

    await logActivity({
      actorId: user.id,
      actorRole: ROLES.STUDENT,
      action: "APPOINTMENT_RESCHEDULE_REQUESTED",
      entityType: "Appointment",
      entityId: appointment.id,
    });

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
