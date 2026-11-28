import { prisma } from "@/lib/prisma";

export async function logActivity(params: {
  actorId?: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: string | null;
}) {
  await prisma.activityLog.create({
    data: {
      actorId: params.actorId ?? null,
      actorRole: params.actorRole,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      details: params.details ?? null,
    },
  });
}

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  type?: "APPOINTMENT" | "REQUEST" | "MESSAGE" | "SYSTEM" | "INFO";
  link?: string;
}) {
  await prisma.notification.create({
    data: {
      userId: params.userId,
      title: params.title,
      message: params.message,
      type: params.type ?? "INFO",
      link: params.link ?? null,
    },
  });
}

export async function getSchedulingRules() {
  const existing = await prisma.schedulingRule.findUnique({
    where: { id: "default" },
  });
  if (existing) return existing;
  return prisma.schedulingRule.create({
    data: { id: "default" },
  });
}
