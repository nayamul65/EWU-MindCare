"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, CalendarPlus, LogIn, LayoutDashboard } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { cn } from "@/lib/utils";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/services", label: "Services" },
  { href: "/counselors", label: "Our Counselors" },
  { href: "/contact", label: "Contact" },
];

export function PublicNavbar({
  currentUserRole,
}: {
  currentUserRole?: "STUDENT" | "COUNSELOR" | "ADMIN" | null;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const dashboardHref =
    currentUserRole === "ADMIN"
      ? "/admin"
      : currentUserRole === "COUNSELOR"
      ? "/counselor"
      : "/student";

  const bookHref = currentUserRole === "STUDENT" ? "/student/book" : "/login?next=/student/book";

  return (
    <header className="sticky top-0 z-40 border-b border-[#D7E1EF] bg-white">
      <div className="mc-container flex h-16 items-center justify-between gap-4">
        <BrandLogo href="/" />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {navLinks.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-[10px] px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#E8F0FC] text-[#173D78]"
                    : "text-[#263449] hover:bg-[#E8F0FC] hover:text-[#173D78]"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {currentUserRole ? (
            <Link
              href={dashboardHref}
              className="inline-flex items-center gap-2 rounded-[10px] bg-[#E8F0FC] px-3.5 py-2 text-sm font-medium text-[#173D78] transition-colors hover:bg-[#D8E5F8]"
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#2457A6] bg-white px-3.5 py-2 text-sm font-medium text-[#173D78] transition-colors hover:bg-[#E8F0FC]"
            >
              <LogIn className="h-4 w-4" />
              Login
            </Link>
          )}
          <Link
            href={bookHref}
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#173D78] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2457A6]"
          >
            <CalendarPlus className="h-4 w-4" />
            Book Appointment
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-[10px] border border-[#D7E1EF] p-2 text-[#173D78] hover:bg-[#E8F0FC] md:hidden"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#D7E1EF] bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {navLinks.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-[10px] px-3 py-2.5 text-sm font-medium",
                    active ? "bg-[#E8F0FC] text-[#173D78]" : "text-[#263449] hover:bg-[#E8F0FC]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="mt-3 flex flex-col gap-2 border-t border-[#D7E1EF] pt-3">
              {currentUserRole ? (
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#E8F0FC] px-4 py-2.5 text-sm font-medium text-[#173D78]"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Go to Dashboard
                </Link>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-[10px] border border-[#2457A6] bg-white px-4 py-2.5 text-sm font-medium text-[#173D78]"
                >
                  <LogIn className="h-4 w-4" />
                  Login
                </Link>
              )}
              <Link
                href={bookHref}
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#173D78] px-4 py-2.5 text-sm font-medium text-white"
              >
                <CalendarPlus className="h-4 w-4" />
                Get Support / Book Appointment
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
