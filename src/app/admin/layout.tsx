import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ROLE_HOME_ROUTES, ROLES } from "@/lib/constants";
import { DashboardShell, type DashboardNavItem } from "@/components/layout/dashboard-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/admin");
  }
  if (user.role !== ROLES.ADMIN) {
    redirect(ROLE_HOME_ROUTES[user.role]);
  }

  const unreadNotifications = await prisma.notification.count({
    where: { userId: user.id, isRead: false },
  });

  const navItems: DashboardNavItem[] = [
    { href: "/admin", label: "Overview", icon: "dashboard" },
    { href: "/admin/students", label: "Students", icon: "students" },
    { href: "/admin/counselors", label: "Counselors", icon: "counselors" },
    { href: "/admin/admins", label: "Administrators", icon: "admins" },
    { href: "/admin/appointments", label: "Appointments", icon: "appointments" },
    { href: "/admin/rules", label: "Scheduling Rules", icon: "rules" },
    { href: "/admin/slideshow", label: "Hero Slideshow", icon: "slideshow" },
    { href: "/admin/reports", label: "Reports & Exports", icon: "reports" },
  ];

  return (
    <DashboardShell
      role={ROLES.ADMIN}
      userName={user.fullName}
      userSubtitle="Platform Administrator"
      navItems={navItems}
      unreadNotifications={unreadNotifications}
    >
      {children}
    </DashboardShell>
  );
}
