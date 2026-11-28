import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { getSchedulingRules, logActivity } from "@/lib/activity";
import { schedulingRuleSchema } from "@/lib/validation";
import { ROLES } from "@/lib/constants";

export async function GET() {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rules = await getSchedulingRules();

  // Check overlapping slots or active appointments across counselors
  const slots = await prisma.availabilitySlot.findMany({
    where: { isActive: true, startTime: { gte: new Date() } },
    include: { counselor: { include: { user: { select: { fullName: true } } } } },
    orderBy: { startTime: "asc" },
  });

  const slotConflicts: Array<{ counselorName: string; slotA: Date; slotB: Date }> = [];
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      const a = slots[i];
      const b = slots[j];
      if (a.counselorId === b.counselorId && a.startTime < b.endTime && a.endTime > b.startTime) {
        slotConflicts.push({
          counselorName: a.counselor.user.fullName,
          slotA: a.startTime,
          slotB: b.startTime,
        });
      }
    }
  }

  return NextResponse.json({ rules, slotConflicts });
}

export async function PATCH(request: Request) {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = schedulingRuleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid scheduling settings" },
      { status: 400 }
    );
  }

  const updated = await prisma.schedulingRule.upsert({
    where: { id: "default" },
    update: parsed.data,
    create: { id: "default", ...parsed.data },
  });

  await logActivity({
    actorId: user.id,
    actorRole: ROLES.ADMIN,
    action: "SCHEDULING_RULES_UPDATED",
    entityType: "SchedulingRule",
    entityId: "default",
    details: `Duration ${updated.defaultDurationMinutes}m, max active ${updated.maxActiveBookingsPerStudent}.`,
  });

  return NextResponse.json({ rules: updated });
}
