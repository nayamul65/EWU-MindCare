"use client";

import * as React from "react";
import { CalendarDays, AlertTriangle, Shield } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, formatStatusLabel, getStatusBadgeTone } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateOnly, formatTimeRange } from "@/lib/utils";

interface AdminAppointmentRow {
  id: string;
  scheduledStart: string;
  scheduledEnd: string;
  mode: string;
  status: string;
  hasConflict: boolean;
  counselor: { id: string; user: { fullName: string } };
  student: { studentIdNumber: string; user: { fullName: string } };
}

export function AdminAppointmentsClient({
  counselors,
}: {
  counselors: Array<{ id: string; name: string }>;
}) {
  const [appointments, setAppointments] = React.useState<AdminAppointmentRow[]>([]);
  const [conflictCount, setConflictCount] = React.useState(0);
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [counselorFilter, setCounselorFilter] = React.useState("ALL");
  const [dateFilter, setDateFilter] = React.useState("");
  const [loading, setLoading] = React.useState(true);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (counselorFilter !== "ALL") params.set("counselorId", counselorFilter);
      if (dateFilter) params.set("date", dateFilter);
      const res = await fetch(`/api/admin/appointments?${params.toString()}`);
      const data = await res.json();
      setAppointments(data.appointments ?? []);
      setConflictCount(data.conflictCount ?? 0);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, counselorFilter, dateFilter]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#173D78]">Appointment Monitoring</h1>
        <p className="text-sm text-[#62738C]">
          Monitor system-wide appointment schedules and detect overlapping conflicts.
        </p>
      </div>

      <Alert tone="info" title="Confidentiality Boundary">
        <span className="inline-flex items-center gap-1.5">
          <Shield className="h-3.5 w-3.5" />
          Administrative monitoring displays operational schedule metadata only. Private counseling
          reasons, session notes, and message threads are excluded.
        </span>
      </Alert>

      {conflictCount > 0 && (
        <Alert tone="warning" title="Scheduling Conflict Detected">
          {conflictCount} active appointment(s) overlap on a counselor&apos;s schedule.
        </Alert>
      )}

      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-3">
          <div>
            <label className="mc-label">Date</label>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="mc-input"
            />
          </div>
          <div>
            <label className="mc-label">Counselor</label>
            <select
              value={counselorFilter}
              onChange={(e) => setCounselorFilter(e.target.value)}
              className="mc-input"
            >
              <option value="ALL">All Counselors</option>
              {counselors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mc-label">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="mc-input"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="RESCHEDULE_REQUESTED">Reschedule Requested</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <Card>
          <CardContent className="p-6 text-sm text-[#62738C]">Loading appointments...</CardContent>
        </Card>
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No appointments match your filters"
          description="Try resetting the date, counselor, or status filter."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#D7E1EF] bg-[#F4F7FC] text-xs text-[#62738C]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Date &amp; Time</th>
                  <th className="px-5 py-3 font-semibold">Student</th>
                  <th className="px-5 py-3 font-semibold">Counselor</th>
                  <th className="px-5 py-3 font-semibold">Mode</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Conflict Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D7E1EF]">
                {appointments.map((a) => (
                  <tr key={a.id}>
                    <td className="px-5 py-3.5 text-xs">
                      <p className="font-semibold text-[#263449]">
                        {formatDateOnly(a.scheduledStart)}
                      </p>
                      <p className="text-[#62738C]">
                        {formatTimeRange(a.scheduledStart, a.scheduledEnd)}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <p className="font-semibold text-[#263449]">{a.student.user.fullName}</p>
                      <p className="font-mono text-[#62738C]">{a.student.studentIdNumber}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium text-[#263449]">
                      {a.counselor.user.fullName}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone="navy">{a.mode.replace("_", " ")}</Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={getStatusBadgeTone(a.status)}>
                        {formatStatusLabel(a.status)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      {a.hasConflict ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#991B1B]">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Overlap
                        </span>
                      ) : (
                        <span className="text-[#166534]">Clear</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
