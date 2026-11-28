import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ROLE_HOME_ROUTES, ROLES } from "@/lib/constants";
import { DashboardShell, type DashboardNavItem } from "@/components/layout/dashboard-shell";

export const dynamic = "force-dynamic";

export default async function CounselorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/counselor");
  }
  if (user.role !== ROLES.COUNSELOR || !user.counselorProfile) {
    redirect(ROLE_HOME_ROUTES[user.role]);
  }

  const counselorId = user.counselorProfile.id;

  const [unreadNotifications, pendingRequests, unreadApptMsgs, unreadAnonMsgs] =
    await Promise.all([
      prisma.notification.count({ where: { userId: user.id, isRead: false } }),
      prisma.counselingRequest.count({
        where: { counselorId, status: { in: ["PENDING", "IN_REVIEW"] } },
      }),
      prisma.message.count({
        where: {
          appointment: { counselorId },
          senderRole: "STUDENT",
          isRead: false,
        },
      }),
      prisma.message.count({
        where: {
          counselingRequest: { counselorId },
          senderRole: "ANONYMOUS_STUDENT",
          isRead: false,
        },
      }),
    ]);

  const navItems: DashboardNavItem[] = [
    { href: "/counselor", label: "Overview", icon: "dashboard" },
    {
      href: "/counselor/requests",
      label: "Counseling Requests",
      icon: "requests",
      badgeCount: pendingRequests,
    },
    { href: "/counselor/appointments", label: "Appointments", icon: "appointments" },
    { href: "/counselor/availability", label: "Availability Slots", icon: "availability" },
    {
      href: "/counselor/messages",
      label: "Student Messages",
      icon: "messages",
      badgeCount: unreadApptMsgs + unreadAnonMsgs,
    },
    { href: "/counselor/profile", label: "Counselor Profile", icon: "profile" },
  ];

  return (
    <DashboardShell
      role={ROLES.COUNSELOR}
      userName={user.fullName}
      userSubtitle={user.counselorProfile.title}
      navItems={navItems}
      unreadNotifications={unreadNotifications}
    >
      {children}
    </DashboardShell>
  );
}
