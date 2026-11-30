import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { availabilitySlotSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";
import { ROLES } from "@/lib/constants";

export async function GET() {
  const user = await requireApiUser([ROLES.COUNSELOR]);
  if (!user || !user.counselorProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const slots = await prisma.availabilitySlot.findMany({
    where: { counselorId: user.counselorProfile.id },
    include: {
      appointment: {
        select: { id: true, status: true, mode: true },
      },
    },
    orderBy: { startTime: "asc" },
  });

  return NextResponse.json({ slots });
}

export async function POST(request: Request) {
  const user = await requireApiUser([ROLES.COUNSELOR]);
  if (!user || !user.counselorProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = availabilitySlotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid time slot" },
      { status: 400 }
    );
  }

  const startTime = new Date(parsed.data.startTime);
  const endTime = new Date(parsed.data.endTime);

  if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
    return NextResponse.json({ error: "Invalid date/time values" }, { status: 400 });
  }
  if (endTime <= startTime) {
    return NextResponse.json({ error: "End time must be after start time." }, { status: 400 });
  }
  if (startTime < new Date()) {
    return NextResponse.json({ error: "Cannot create availability slots in the past." }, { status: 400 });
  }

  // Prevent overlapping slots for the same counselor
  const overlap = await prisma.availabilitySlot.findFirst({
    where: {
      counselorId: user.counselorProfile.id,
      isActive: true,
      startTime: { lt: endTime },
      endTime: { gt: startTime },
    },
  });

  if (overlap) {
    return NextResponse.json(
      { error: "This time range overlaps with an existing availability slot." },
      { status: 409 }
    );
  }

  const slot = await prisma.availabilitySlot.create({
    data: {
      counselorId: user.counselorProfile.id,
      startTime,
      endTime,
      mode: parsed.data.mode,
      isBooked: false,
      isActive: true,
    },
  });

  await logActivity({
    actorId: user.id,
    actorRole: ROLES.COUNSELOR,
    action: "AVAILABILITY_SLOT_CREATED",
    entityType: "AvailabilitySlot",
    entityId: slot.id,
  });

  return NextResponse.json({ slot }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await requireApiUser([ROLES.COUNSELOR]);
  if (!user || !user.counselorProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { id, mode, startTime, endTime } = body as {
    id?: string;
    mode?: "IN_PERSON" | "ONLINE" | "EITHER";
    startTime?: string;
    endTime?: string;
  };
  if (!id) {
    return NextResponse.json({ error: "Slot ID is required" }, { status: 400 });
  }

  const slot = await prisma.availabilitySlot.findUnique({ where: { id } });
  if (!slot || slot.counselorId !== user.counselorProfile.id) {
    return NextResponse.json({ error: "Slot not found" }, { status: 404 });
  }
  if (slot.isBooked) {
    return NextResponse.json(
      { error: "Booked slots cannot be edited. Cancel or resolve the appointment first." },
      { status: 400 }
    );
  }

  const nextStart = startTime ? new Date(startTime) : slot.startTime;
  const nextEnd = endTime ? new Date(endTime) : slot.endTime;
  if (Number.isNaN(nextStart.getTime()) || Number.isNaN(nextEnd.getTime())) {
    return NextResponse.json({ error: "Invalid date/time values" }, { status: 400 });
  }
  if (nextStart < new Date()) {
    return NextResponse.json({ error: "Cannot schedule availability slots in the past." }, { status: 400 });
  }
  if (nextEnd <= nextStart) {
    return NextResponse.json({ error: "End time must be after start time." }, { status: 400 });
  }

  const overlap = await prisma.availabilitySlot.findFirst({
    where: {
      counselorId: user.counselorProfile.id,
      id: { not: slot.id },
      isActive: true,
      startTime: { lt: nextEnd },
      endTime: { gt: nextStart },
    },
  });
  if (overlap) {
    return NextResponse.json({ error: "Updated time overlaps another slot." }, { status: 409 });
  }

  const updated = await prisma.availabilitySlot.update({
    where: { id: slot.id },
    data: {
      startTime: nextStart,
      endTime: nextEnd,
      mode: mode ?? slot.mode,
    },
  });

  return NextResponse.json({ slot: updated });
}

export async function DELETE(request: Request) {
  const user = await requireApiUser([ROLES.COUNSELOR]);
  if (!user || !user.counselorProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Slot ID is required" }, { status: 400 });
  }

  const slot = await prisma.availabilitySlot.findUnique({ where: { id } });
  if (!slot || slot.counselorId !== user.counselorProfile.id) {
    return NextResponse.json({ error: "Slot not found" }, { status: 404 });
  }
  if (slot.isBooked) {
    return NextResponse.json(
      { error: "Cannot delete a booked slot. Manage the linked appointment first." },
      { status: 400 }
    );
  }

  await prisma.availabilitySlot.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
