import Link from "next/link";
import { BarChart3, Users, UserCheck, CalendarDays, Activity } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ROLES } from "@/lib/constants";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [
    totalStudents,
    totalCounselors,
    appointments,
    pendingRequestsCount,
    recentActivities,
    counselors,
  ] = await Promise.all([
    prisma.user.count({ where: { role: ROLES.STUDENT } }),
    prisma.user.count({ where: { role: ROLES.COUNSELOR } }),
    prisma.appointment.findMany({
      select: { id: true, status: true, counselorId: true },
    }),
    prisma.counselingRequest.count({
      where: { status: { in: ["PENDING", "IN_REVIEW"] } },
    }),
    prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { actor: { select: { fullName: true } } },
    }),
    prisma.counselorProfile.findMany({
      include: { user: { select: { fullName: true } } },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const totalAppointments = appointments.length;
  const completedAppointments = appointments.filter((a) => a.status === "COMPLETED").length;

  const statusBreakdown = [
    {
      label: "Confirmed",
      count: appointments.filter((a) => a.status === "CONFIRMED").length,
    },
    {
      label: "Pending",
      count: appointments.filter((a) => a.status === "PENDING").length,
    },
    {
      label: "Completed",
      count: completedAppointments,
    },
    {
      label: "Reschedule",
      count: appointments.filter((a) => a.status === "RESCHEDULE_REQUESTED").length,
    },
    {
      label: "Cancelled / Rejected",
      count: appointments.filter((a) => ["CANCELLED", "REJECTED"].includes(a.status)).length,
    },
  ];

  const maxStatusCount = Math.max(1, ...statusBreakdown.map((s) => s.count));

  const counselorWorkload = counselors.map((c) => ({
    name: c.user.fullName,
    total: appointments.filter((a) => a.counselorId === c.id).length,
    completed: appointments.filter((a) => a.counselorId === c.id && a.status === "COMPLETED")
      .length,
  }));
  const maxWorkload = Math.max(1, ...counselorWorkload.map((w) => w.total));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#173D78]">
            Administration Overview
          </h1>
          <p className="text-sm text-[#62738C]">
            Real-time operational metrics, governance controls, and audit logs.
          </p>
        </div>
        <Link
          href="/admin/reports"
          className="inline-flex items-center gap-2 rounded-[10px] bg-[#173D78] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2457A6]"
        >
          <BarChart3 className="h-4 w-4" />
          Generate Report
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-[#2457A6]">
              <span className="text-xs font-medium text-[#62738C]">Total Students</span>
              <Users className="h-4 w-4" />
            </div>
            <p className="mt-2 font-heading text-2xl font-bold text-[#173D78]">{totalStudents}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-[#2457A6]">
              <span className="text-xs font-medium text-[#62738C]">Total Counselors</span>
              <UserCheck className="h-4 w-4" />
            </div>
            <p className="mt-2 font-heading text-2xl font-bold text-[#173D78]">
              {totalCounselors}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-[#2457A6]">
              <span className="text-xs font-medium text-[#62738C]">Total Appointments</span>
              <CalendarDays className="h-4 w-4" />
            </div>
            <p className="mt-2 font-heading text-2xl font-bold text-[#263449]">
              {totalAppointments}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#62738C]">Pending Requests</p>
            <p className="mt-2 font-heading text-2xl font-bold text-[#263449]">
              {pendingRequestsCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-[#62738C]">Completed Sessions</p>
            <p className="mt-2 font-heading text-2xl font-bold text-[#263449]">
              {completedAppointments}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Real Database-Computed Visualizations */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="font-heading text-base font-semibold text-[#263449]">
              Appointment Status Breakdown (Live DB)
            </h2>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {statusBreakdown.map((item) => {
              const pct = Math.round((item.count / maxStatusCount) * 100);
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#263449]">{item.label}</span>
                    <span className="font-semibold text-[#173D78]">{item.count}</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E8F0FC]">
                    <div
                      className="h-full rounded-full bg-[#173D78]"
                      style={{ width: `${item.count === 0 ? 0 : Math.max(6, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="font-heading text-base font-semibold text-[#263449]">
              Counselor Session Distribution (Live DB)
            </h2>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {counselorWorkload.map((w) => {
              const pct = Math.round((w.total / maxWorkload) * 100);
              return (
                <div key={w.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#263449]">{w.name}</span>
                    <span className="text-[#62738C]">
                      {w.total} total ({w.completed} completed)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E8F0FC]">
                    <div
                      className="h-full rounded-full bg-[#2457A6]"
                      style={{ width: `${w.total === 0 ? 0 : Math.max(6, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Audit Activity Log */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <Activity className="h-4 w-4 text-[#2457A6]" />
          <h2 className="font-heading text-base font-semibold text-[#263449]">
            Recent System Activity Log
          </h2>
        </CardHeader>
        <CardContent>
          {recentActivities.length === 0 ? (
            <p className="text-sm text-[#62738C]">No activity entries recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#D7E1EF] text-[#62738C]">
                  <tr>
                    <th className="py-2.5 pr-4 font-semibold">Action</th>
                    <th className="py-2.5 pr-4 font-semibold">Actor</th>
                    <th className="py-2.5 pr-4 font-semibold">Entity</th>
                    <th className="py-2.5 pr-4 font-semibold">Details</th>
                    <th className="py-2.5 font-semibold">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D7E1EF]">
                  {recentActivities.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 pr-4 font-semibold text-[#173D78]">{log.action}</td>
                      <td className="py-2.5 pr-4">
                        <Badge tone="navy">{log.actorRole}</Badge>{" "}
                        <span className="text-[#263449]">
                          {log.actor?.fullName ?? (log.actorRole === "ANONYMOUS_STUDENT" ? "Protected" : "System")}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 text-[#62738C]">{log.entityType}</td>
                      <td className="py-2.5 pr-4 text-[#62738C]">{log.details ?? "—"}</td>
                      <td className="py-2.5 text-[#62738C]">{formatDateTime(log.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
