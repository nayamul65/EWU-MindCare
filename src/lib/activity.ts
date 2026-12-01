import { prisma } from "@/lib/prisma";
import { sendAppointmentNotificationEmail } from "@/lib/mail";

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

  // Only send appointment email updates for opted-in students; never fail the main action
  // and never send emails for anonymous/request threads.
  if (params.type === "APPOINTMENT") {
    try {
      const recipient = await prisma.user.findUnique({
        where: { id: params.userId },
        select: {
          email: true,
          role: true,
          isActive: true,
          studentProfile: { select: { emailNotifications: true } },
        },
      });
      if (
        recipient &&
        recipient.isActive &&
        recipient.role === "STUDENT" &&
        recipient.studentProfile?.emailNotifications
      ) {
        await sendAppointmentNotificationEmail({
          to: recipient.email,
          title: params.title,
          portalPath: params.link || "/student/appointments",
        });
      }
    } catch (error) {
      console.error("[EWU MindCare Notification Email] Non-fatal dispatch error:", error);
    }
  }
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
