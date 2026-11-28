import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, ClipboardList, Clock, MessageSquare } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge, formatStatusLabel, getStatusBadgeTone } from "@/components/ui/badge";
import { NotificationsPanel } from "@/components/student/notifications-panel";
import { formatDateTime, formatTimeRange } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CounselorDashboardPage() {
  const user = await getCurrentUser();
  if (!user || !user.counselorProfile) redirect("/login");

  const counselorId = user.counselorProfile.id;
  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);

  const [pendingRequestsCount, appointments, recentMessages, notifications] = await Promise.all([
    prisma.counselingRequest.count({
      where: { counselorId, status: { in: ["PENDING", "IN_REVIEW"] } },
    }),
    prisma.appointment.findMany({
      where: { counselorId },
      include: {
        student: { include: { user: { select: { fullName: true } } } },
      },
      orderBy: { scheduledStart: "asc" },
    }),
    prisma.message.findMany({
      where: {
        OR: [
          { appointment: { counselorId }, senderRole: "STUDENT" },
          { counselingRequest: { counselorId }, senderRole: "ANONYMOUS_STUDENT" },
        ],
      },
      include: {
        sender: { select: { fullName: true } },
        counselingRequest: { select: { anonymousCaseCode: true, isAnonymous: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  const upcoming = appointments.filter(
    (a) => ["CONFIRMED", "PENDING", "RESCHEDULE_REQUESTED"].includes(a.status) && a.scheduledEnd >= now
  );
  const todaysSchedule = appointments.filter(
    (a) =>
      ["CONFIRMED", "PENDING"].includes(a.status) &&
      a.scheduledStart >= startOfDay &&
      a.scheduledStart <= endOfDay
  );
  const completedCount = appointments.filter((a) => a.status === "COMPLETED").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#173D78]">
            Counselor Workspace
          </h1>
          <p className="text-sm text-[#62738C]">
            Review assigned requests, manage your availability slots, and support students.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/counselor/availability"
            className="inline-flex items-center gap-2 rounded-[10px] bg-[#E8F0FC] px-4 py-2.5 text-sm font-medium text-[#173D78] hover:bg-[#D8E5F8]"
          >
            <Clock className="h-4 w-4" />
            Manage Slots
          </Link>
          <Link
            href="/counselor/requests"
            className="inline-flex items-center gap-2 rounded-[10px] bg-[#173D78] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2457A6]"
          >
            <ClipboardList className="h-4 w-4" />
            Review Requests
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#62738C]">Pending Requests</p>
            <p className="mt-1.5 font-heading text-2xl font-bold text-[#173D78]">
              {pendingRequestsCount}
            </p>
            <Link href="/counselor/requests" className="mt-1 inline-block text-xs text-[#2457A6] hover:underline">
              Review queue
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#62738C]">Upcoming Appointments</p>
            <p className="mt-1.5 font-heading text-2xl font-bold text-[#263449]">
              {upcoming.length}
            </p>
            <p className="mt-1 text-xs text-[#62738C]">Active schedule</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#62738C]">Today&apos;s Sessions</p>
            <p className="mt-1.5 font-heading text-2xl font-bold text-[#263449]">
              {todaysSchedule.length}
            </p>
            <p className="mt-1 text-xs text-[#62738C]">Scheduled for today</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#62738C]">Completed Sessions</p>
            <p className="mt-1.5 font-heading text-2xl font-bold text-[#263449]">
              {completedCount}
            </p>
            <p className="mt-1 text-xs text-[#62738C]">Total completed</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-[#2457A6]" />
                <h2 className="font-heading text-base font-semibold text-[#263449]">
                  Today&apos;s Schedule &amp; Upcoming Sessions
                </h2>
              </div>
              <Link href="/counselor/appointments" className="text-xs font-medium text-[#2457A6] hover:underline">
                Manage all
              </Link>
            </CardHeader>
            <CardContent>
              {upcoming.length === 0 ? (
                <p className="text-sm text-[#62738C]">No upcoming sessions scheduled.</p>
              ) : (
                <ul className="divide-y divide-[#D7E1EF]">
                  {upcoming.slice(0, 5).map((appt) => (
                    <li
                      key={appt.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#263449]">
                          {appt.student.user.fullName}
                        </p>
                        <p className="text-xs text-[#62738C]">
                          {formatDateTime(appt.scheduledStart)} ·{" "}
                          {formatTimeRange(appt.scheduledStart, appt.scheduledEnd)} ·{" "}
                          {appt.mode.replace("_", " ")}
                        </p>
                      </div>
                      <Badge tone={getStatusBadgeTone(appt.status)}>
                        {formatStatusLabel(appt.status)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#2457A6]" />
                <h2 className="font-heading text-base font-semibold text-[#263449]">
                  Recent Student Messages
                </h2>
              </div>
              <Link href="/counselor/messages" className="text-xs font-medium text-[#2457A6] hover:underline">
                Open inbox
              </Link>
            </CardHeader>
            <CardContent>
              {recentMessages.length === 0 ? (
                <p className="text-sm text-[#62738C]">No recent messages from students.</p>
              ) : (
                <ul className="divide-y divide-[#D7E1EF]">
                  {recentMessages.map((m) => (
                    <li key={m.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#263449]">
                          {m.senderRole === "ANONYMOUS_STUDENT"
                            ? `Anonymous Case (${m.counselingRequest?.anonymousCaseCode ?? "ANON"})`
                            : m.sender?.fullName ?? "Student"}
                        </p>
                        <span className="text-[11px] text-[#62738C]">
                          {formatDateTime(m.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-[#62738C]">{m.body}</p>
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
