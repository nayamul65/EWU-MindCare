import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { ROLES } from "@/lib/constants";

export async function GET(request: Request) {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const counselorId = searchParams.get("counselorId");
  const date = searchParams.get("date");

  const where: Record<string, unknown> = {};
  if (status && status !== "ALL") where.status = status;
  if (counselorId && counselorId !== "ALL") where.counselorId = counselorId;
  if (date) {
    const start = new Date(`${date}T00:00:00`);
    const end = new Date(`${date}T23:59:59.999`);
    if (!Number.isNaN(start.getTime())) {
      where.scheduledStart = { gte: start, lte: end };
    }
  }

  // Admin appointment monitoring returns operational metadata only;
  // confidential counseling reason/messages are NOT exposed in administrative monitoring.
  const appointments = await prisma.appointment.findMany({
    where,
    select: {
      id: true,
      scheduledStart: true,
      scheduledEnd: true,
      mode: true,
      status: true,
      createdAt: true,
      counselorId: true,
      studentId: true,
      counselor: {
        select: {
          id: true,
          user: { select: { fullName: true } },
        },
      },
      student: {
        select: {
          studentIdNumber: true,
          user: { select: { fullName: true } },
        },
      },
    },
    orderBy: { scheduledStart: "desc" },
    take: 200,
  });

  // Detect any overlapping active appointments for the same counselor
  const active = appointments.filter((a) =>
    ["PENDING", "CONFIRMED", "RESCHEDULE_REQUESTED"].includes(a.status)
  );
  const conflictIds = new Set<string>();
  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i];
      const b = active[j];
      if (
        a.counselorId === b.counselorId &&
        a.scheduledStart < b.scheduledEnd &&
        a.scheduledEnd > b.scheduledStart
      ) {
        conflictIds.add(a.id);
        conflictIds.add(b.id);
      }
    }
  }

  const enriched = appointments.map((a) => ({
    ...a,
    hasConflict: conflictIds.has(a.id),
  }));

  return NextResponse.json({
    appointments: enriched,
    conflictCount: conflictIds.size,
  });
}
