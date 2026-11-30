import type { Prisma, SchedulingRule } from "@prisma/client";

export interface ValidateSlotParams {
  tx: Prisma.TransactionClient;
  studentId: string;
  counselorId: string;
  slotId: string;
  mode: string;
  rules: SchedulingRule;
  excludeAppointmentId?: string;
  checkAcceptingNew?: boolean;
}

export type ValidateSlotResult =
  | {
      ok: true;
      slot: Prisma.AvailabilitySlotGetPayload<{
        include: { counselor: { include: { user: true } } };
      }>;
    }
  | {
      ok: false;
      error: string;
      status: 400 | 404 | 409;
    };

/**
 * Validates that an AvailabilitySlot is bookable for a student under current
 * SchedulingRule policies and without overlapping another active appointment.
 */
export async function validateSlotForStudent({
  tx,
  studentId,
  counselorId,
  slotId,
  mode,
  rules,
  excludeAppointmentId,
  checkAcceptingNew = true,
}: ValidateSlotParams): Promise<ValidateSlotResult> {
  const slot = await tx.availabilitySlot.findUnique({
    where: { id: slotId },
    include: {
      counselor: { include: { user: true } },
    },
  });

  if (!slot || slot.counselorId !== counselorId) {
    return {
      ok: false,
      error: "Selected time slot does not belong to this counselor.",
      status: 404,
    };
  }

  if (!slot.isActive || slot.isBooked) {
    return {
      ok: false,
      error: "This time slot is no longer available.",
      status: 409,
    };
  }

  if (!slot.counselor.user.isActive || (checkAcceptingNew && !slot.counselor.isAcceptingNew)) {
    return {
      ok: false,
      error: "This counselor is not currently accepting new appointments.",
      status: 400,
    };
  }

  if (slot.mode !== "EITHER" && slot.mode !== mode) {
    return {
      ok: false,
      error: `This slot only supports ${slot.mode.replace("_", " ").toLowerCase()} sessions.`,
      status: 400,
    };
  }

  const now = new Date();
  const minAllowed = new Date(now.getTime() + rules.minAdvanceBookingHours * 60 * 60 * 1000);
  if (slot.startTime < minAllowed) {
    return {
      ok: false,
      error: `Appointments must be booked at least ${rules.minAdvanceBookingHours} hour(s) in advance.`,
      status: 400,
    };
  }

  if (!rules.allowSameDayBooking) {
    const sameDay =
      slot.startTime.getFullYear() === now.getFullYear() &&
      slot.startTime.getMonth() === now.getMonth() &&
      slot.startTime.getDate() === now.getDate();
    if (sameDay) {
      return {
        ok: false,
        error: "Same-day bookings are disabled by administrator scheduling rules.",
        status: 400,
      };
    }
  }

  const overlapping = await tx.appointment.findFirst({
    where: {
      studentId,
      ...(excludeAppointmentId ? { id: { not: excludeAppointmentId } } : {}),
      status: { in: ["PENDING", "CONFIRMED", "RESCHEDULE_REQUESTED"] },
      scheduledStart: { lt: slot.endTime },
      scheduledEnd: { gt: slot.startTime },
    },
  });

  if (overlapping) {
    return {
      ok: false,
      error: "You already have another active or pending appointment overlapping this time.",
      status: 409,
    };
  }

  return { ok: true, slot };
}
