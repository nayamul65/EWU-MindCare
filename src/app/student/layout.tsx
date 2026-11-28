import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ROLE_HOME_ROUTES, ROLES } from "@/lib/constants";
import { DashboardShell, type DashboardNavItem } from "@/components/layout/dashboard-shell";

export const dynamic = "force-dynamic";

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/student");
  }
  if (user.role !== ROLES.STUDENT || !user.studentProfile) {
    redirect(ROLE_HOME_ROUTES[user.role]);
  }

  const [unreadNotifications, unreadMessages] = await Promise.all([
    prisma.notification.count({
      where: { userId: user.id, isRead: false },
    }),
    prisma.message.count({
      where: {
        appointment: { studentId: user.studentProfile.id },
        senderRole: "COUNSELOR",
        isRead: false,
      },
    }),
  ]);

  const navItems: DashboardNavItem[] = [
    { href: "/student", label: "Overview", icon: "dashboard" },
    { href: "/student/book", label: "Book Appointment", icon: "book" },
    { href: "/student/appointments", label: "My Appointments", icon: "appointments" },
    { href: "/student/anonymous", label: "Anonymous Request", icon: "anonymous" },
    {
      href: "/student/messages",
      label: "Messages",
      icon: "messages",
      badgeCount: unreadMessages,
    },
    { href: "/student/reviews", label: "Reviews", icon: "reviews" },
    { href: "/student/profile", label: "Profile & Settings", icon: "profile" },
  ];

  return (
    <DashboardShell
      role={ROLES.STUDENT}
      userName={user.fullName}
      userSubtitle={`${user.studentProfile.studentIdNumber} · ${user.studentProfile.department ?? "EWU Student"}`}
      navItems={navItems}
      unreadNotifications={unreadNotifications}
    >
      {children}
    </DashboardShell>
  );
}
