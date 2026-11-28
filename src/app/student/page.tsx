import Link from "next/link";
import { CalendarPlus, CalendarDays, Shield, MessageSquare, Clock } from "lucide-react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge, formatStatusLabel, getStatusBadgeTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { NotificationsPanel } from "@/components/student/notifications-panel";
import { formatDateOnly, formatTimeRange } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function StudentDashboardPage() {
  const user = await getCurrentUser();
  if (!user || !user.studentProfile) redirect("/login");

  const studentId = user.studentProfile.id;

  const [appointments, notifications, unreadMessages] = await Promise.all([
    prisma.appointment.findMany({
      where: { studentId },
      include: {
        counselor: { include: { user: { select: { fullName: true } } } },
      },
      orderBy: { scheduledStart: "asc" },
    }),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.message.count({
      where: {
        appointment: { studentId },
        senderRole: "COUNSELOR",
        isRead: false,
      },
    }),
  ]);

  const now = new Date();
  const upcoming = appointments.find(
    (a) => ["CONFIRMED", "PENDING", "RESCHEDULE_REQUESTED"].includes(a.status) && a.scheduledEnd >= now
  );
  const pendingCount = appointments.filter((a) => a.status === "PENDING").length;
  const completedCount = appointments.filter((a) => a.status === "COMPLETED").length;
  const recentActivity = [...appointments].reverse().slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#173D78]">
            Welcome back, {user.fullName.split(" ")[0]}
          </h1>
          <p className="text-sm text-[#62738C]">
            Manage your counseling appointments, private messages, and anonymous requests.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/student/anonymous"
            className="inline-flex items-center gap-2 rounded-[10px] bg-[#E8F0FC] px-4 py-2.5 text-sm font-medium text-[#173D78] hover:bg-[#D8E5F8]"
          >
            <Shield className="h-4 w-4" />
            Anonymous Request
          </Link>
          <Link
            href="/student/book"
            className="inline-flex items-center gap-2 rounded-[10px] bg-[#173D78] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2457A6]"
          >
            <CalendarPlus className="h-4 w-4" />
            Book Appointment
          </Link>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#62738C]">Next Appointment</p>
            <p className="mt-1.5 font-heading text-lg font-bold text-[#173D78]">
              {upcoming ? formatDateOnly(upcoming.scheduledStart) : "None scheduled"}
            </p>
            <p className="mt-1 text-xs text-[#62738C]">
              {upcoming ? upcoming.counselor.user.fullName : "Book a slot anytime"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#62738C]">Pending Requests</p>
            <p className="mt-1.5 font-heading text-2xl font-bold text-[#263449]">{pendingCount}</p>
            <p className="mt-1 text-xs text-[#62738C]">Awaiting counselor review</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#62738C]">Completed Sessions</p>
            <p className="mt-1.5 font-heading text-2xl font-bold text-[#263449]">
              {completedCount}
            </p>
            <p className="mt-1 text-xs text-[#62738C]">Eligible for feedback</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#62738C]">Unread Messages</p>
            <p className="mt-1.5 font-heading text-2xl font-bold text-[#263449]">
              {unreadMessages}
            </p>
            <Link href="/student/messages" className="mt-1 inline-block text-xs font-medium text-[#2457A6] hover:underline">
              Open inbox
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Upcoming Appointment Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-[#2457A6]" />
                <h2 className="font-heading text-base font-semibold text-[#263449]">
                  Upcoming Appointment
                </h2>
              </div>
              <Link href="/student/appointments" className="text-xs font-medium text-[#2457A6] hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent>
              {upcoming ? (
                <div className="space-y-3 rounded-[10px] border border-[#D7E1EF] bg-[#F4F7FC] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#263449]">
                        {upcoming.counselor.user.fullName}
                      </p>
                      <p className="text-xs text-[#62738C]">{upcoming.counselor.title}</p>
                    </div>
                    <Badge tone={getStatusBadgeTone(upcoming.status)}>
                      {formatStatusLabel(upcoming.status)}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-[#263449]">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-[#2457A6]" />
                      {formatDateOnly(upcoming.scheduledStart)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[#2457A6]" />
                      {formatTimeRange(upcoming.scheduledStart, upcoming.scheduledEnd)}
                    </span>
                    <span className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-[#173D78] border border-[#D7E1EF]">
                      {upcoming.mode.replace("_", " ")}
                    </span>
                  </div>
                  <p className="text-xs text-[#62738C]">{upcoming.reason}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link
                      href="/student/messages"
                      className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#173D78] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2457A6]"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Message Counselor
                    </Link>
                    <Link
                      href="/student/appointments"
                      className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#2457A6] bg-white px-3 py-1.5 text-xs font-medium text-[#173D78] hover:bg-[#E8F0FC]"
                    >
                      Manage Booking
                    </Link>
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={CalendarDays}
                  title="No upcoming appointment"
                  description="Schedule a private counseling session with one of our university counselors."
                  action={
                    <Link
                      href="/student/book"
                      className="inline-flex items-center gap-2 rounded-[10px] bg-[#173D78] px-4 py-2 text-sm font-medium text-white hover:bg-[#2457A6]"
                    >
                      <CalendarPlus className="h-4 w-4" />
                      Book an Appointment
                    </Link>
                  }
                />
              )}
            </CardContent>
          </Card>

          {/* Recent Counseling Activity */}
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Recent Counseling Activity
              </h2>
            </CardHeader>
            <CardContent>
              {recentActivity.length === 0 ? (
                <p className="text-sm text-[#62738C]">No appointment activity recorded yet.</p>
              ) : (
                <ul className="divide-y divide-[#D7E1EF]">
                  {recentActivity.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#263449]">
                          {item.counselor.user.fullName}
                        </p>
                        <p className="text-xs text-[#62738C]">
                          {formatDateOnly(item.scheduledStart)} ·{" "}
                          {formatTimeRange(item.scheduledStart, item.scheduledEnd)}
                        </p>
                      </div>
                      <Badge tone={getStatusBadgeTone(item.status)}>
                        {formatStatusLabel(item.status)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <NotificationsPanel initialNotifications={notifications} />
        </div>
      </div>
    </div>
  );
}
