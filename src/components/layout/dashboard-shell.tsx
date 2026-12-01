"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CalendarPlus,
  CalendarDays,
  Shield,
  MessageSquare,
  Star,
  UserCog,
  ClipboardList,
  Clock,
  Users,
  UserCheck,
  SlidersHorizontal,
  BarChart3,
  Bell,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Image as ImageIcon,
  ShieldCheck,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/constants";

export type NavIconName =
  | "dashboard"
  | "book"
  | "appointments"
  | "anonymous"
  | "messages"
  | "reviews"
  | "profile"
  | "requests"
  | "availability"
  | "students"
  | "counselors"
  | "rules"
  | "reports"
  | "slideshow"
  | "admins";

const iconMap: Record<NavIconName, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  book: CalendarPlus,
  appointments: CalendarDays,
  anonymous: Shield,
  messages: MessageSquare,
  reviews: Star,
  profile: UserCog,
  requests: ClipboardList,
  availability: Clock,
  students: Users,
  counselors: UserCheck,
  rules: SlidersHorizontal,
  reports: BarChart3,
  slideshow: ImageIcon,
  admins: ShieldCheck,
};

export interface DashboardNavItem {
  href: string;
  label: string;
  icon: NavIconName;
  badgeCount?: number;
}

export function DashboardShell({
  role,
  userName,
  userSubtitle,
  navItems,
  unreadNotifications = 0,
  children,
}: {
  role: UserRole;
  userName: string;
  userSubtitle: string;
  navItems: DashboardNavItem[];
  unreadNotifications?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);

  const roleLabel =
    role === "STUDENT" ? "Student Portal" : role === "COUNSELOR" ? "Counselor Portal" : "Admin Portal";

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const navList = (
    <nav className="space-y-1" aria-label="Dashboard navigation">
      {navItems.map((item) => {
        const Icon = iconMap[item.icon];
        const isRoot = item.href === "/student" || item.href === "/counselor" || item.href === "/admin";
        const active = isRoot
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setSidebarOpen(false)}
            className={cn(
              "flex items-center justify-between rounded-[10px] px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-[#173D78] text-white"
                : "text-[#263449] hover:bg-[#E8F0FC] hover:text-[#173D78]"
            )}
          >
            <span className="flex items-center gap-2.5">
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </span>
            {typeof item.badgeCount === "number" && item.badgeCount > 0 && (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-semibold",
                  active ? "bg-white/20 text-white" : "bg-[#E8F0FC] text-[#173D78]"
                )}
              >
                {item.badgeCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F7FC]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#D7E1EF] bg-white lg:flex">
        <div className="border-b border-[#D7E1EF] px-5 py-4">
          <BrandLogo href="/" compact />
          <div className="mt-3 inline-flex items-center rounded-[8px] border border-[#D7E1EF] bg-[#E8F0FC] px-2.5 py-1 text-xs font-semibold text-[#173D78]">
            {roleLabel}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-3.5 py-4">{navList}</div>
        <div className="border-t border-[#D7E1EF] p-4 space-y-2.5">
          <Link
            href="/"
            className="flex items-center justify-between rounded-[10px] px-3 py-2 text-xs font-medium text-[#62738C] hover:bg-[#E8F0FC] hover:text-[#173D78]"
          >
            <span>Public Website</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center gap-2 rounded-[10px] border border-[#D7E1EF] bg-white px-3 py-2 text-sm font-medium text-[#263449] transition-colors hover:bg-[#E8F0FC] hover:text-[#173D78] disabled:opacity-55"
          >
            <LogOut className="h-4 w-4" />
            <span>{loggingOut ? "Signing out..." : "Sign Out"}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#263449]/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-[#D7E1EF] bg-white">
            <div className="flex items-center justify-between border-b border-[#D7E1EF] px-4 py-4">
              <BrandLogo href="/" compact />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-[8px] p-1.5 text-[#62738C] hover:bg-[#E8F0FC] hover:text-[#173D78]"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="px-4 pt-3">
              <div className="inline-flex items-center rounded-[8px] border border-[#D7E1EF] bg-[#E8F0FC] px-2.5 py-1 text-xs font-semibold text-[#173D78]">
                {roleLabel}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-3.5 py-4">{navList}</div>
            <div className="border-t border-[#D7E1EF] p-4 space-y-2">
              <Link
                href="/"
                className="flex items-center justify-between rounded-[10px] px-3 py-2 text-xs font-medium text-[#62738C] hover:bg-[#E8F0FC] hover:text-[#173D78]"
              >
                <span>Public Website</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex w-full items-center gap-2 rounded-[10px] border border-[#D7E1EF] bg-white px-3 py-2 text-sm font-medium text-[#263449] hover:bg-[#E8F0FC]"
              >
                <LogOut className="h-4 w-4" />
                <span>{loggingOut ? "Signing out..." : "Sign Out"}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#D7E1EF] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-[10px] border border-[#D7E1EF] p-2 text-[#173D78] hover:bg-[#E8F0FC] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-sm font-semibold text-[#263449]">{userName}</p>
              <p className="text-xs text-[#62738C]">{userSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href={role === "STUDENT" ? "/student" : role === "COUNSELOR" ? "/counselor" : "/admin"}
              className="relative inline-flex items-center gap-1.5 rounded-[10px] border border-[#D7E1EF] bg-white px-3 py-1.5 text-xs font-medium text-[#263449] hover:bg-[#E8F0FC] hover:text-[#173D78]"
              title="Notifications"
            >
              <Bell className="h-4 w-4 text-[#2457A6]" />
              <span className="hidden sm:inline">Notifications</span>
              {unreadNotifications > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#173D78] px-1.5 text-[11px] font-semibold text-white">
                  {unreadNotifications}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
