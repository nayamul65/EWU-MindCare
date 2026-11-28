"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarDays, Clock, RefreshCw, XCircle, CalendarPlus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, formatStatusLabel, getStatusBadgeTone } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { ConfirmModal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateOnly, formatTimeRange } from "@/lib/utils";

interface AppointmentRow {
  id: string;
  counselorId: string;
  scheduledStart: string;
  scheduledEnd: string;
  mode: string;
  status: string;
  reason: string;
  cancellationReason: string | null;
  rejectionReason: string | null;
  rescheduleReason: string | null;
  counselor: {
    id: string;
    title: string;
    user: { fullName: string };
  };
}

interface CounselorWithSlots {
  id: string;
  availableSlots: Array<{
    id: string;
    startTime: string;
    endTime: string;
    mode: string;
  }>;
}

export function StudentAppointmentsClient() {
  const [appointments, setAppointments] = React.useState<AppointmentRow[]>([]);
  const [counselors, setCounselors] = React.useState<CounselorWithSlots[]>([]);
  const [tab, setTab] = React.useState<"UPCOMING" | "PENDING" | "COMPLETED" | "CLOSED">("UPCOMING");
  const [loading, setLoading] = React.useState(true);
  const [feedback, setFeedback] = React.useState<{ tone: "success" | "error"; text: string } | null>(
    null
  );

  // Cancel modal state
  const [cancelTarget, setCancelTarget] = React.useState<AppointmentRow | null>(null);
  const [cancelReason, setCancelReason] = React.useState("");
  const [actionLoading, setActionLoading] = React.useState(false);

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = React.useState<AppointmentRow | null>(null);
  const [newSlotId, setNewSlotId] = React.useState("");
  const [rescheduleReason, setRescheduleReason] = React.useState("");

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const [apptRes, cRes] = await Promise.all([
        fetch("/api/student/appointments"),
        fetch("/api/student/counselors"),
      ]);
      const apptData = await apptRes.json();
      const cData = await cRes.json();
      setAppointments(apptData.appointments ?? []);
      setCounselors(cData.counselors ?? []);
    } catch {
      setFeedback({ tone: "error", text: "Unable to load appointments." });
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = appointments.filter((a) => {
    if (tab === "UPCOMING") return ["CONFIRMED", "RESCHEDULE_REQUESTED"].includes(a.status);
    if (tab === "PENDING") return a.status === "PENDING";
    if (tab === "COMPLETED") return a.status === "COMPLETED";
    return ["CANCELLED", "REJECTED"].includes(a.status);
  });

  async function submitCancel() {
    if (!cancelTarget) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/student/appointments/${cancelTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel", reason: cancelReason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "error", text: data.error ?? "Cancellation failed." });
      } else {
        setFeedback({ tone: "success", text: "Appointment cancelled and slot released." });
        setCancelTarget(null);
        setCancelReason("");
        await loadData();
      }
    } finally {
      setActionLoading(false);
    }
  }

  async function submitReschedule() {
    if (!rescheduleTarget) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/student/appointments/${rescheduleTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reschedule",
          newSlotId,
          reason: rescheduleReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "error", text: data.error ?? "Reschedule request failed." });
      } else {
        setFeedback({
          tone: "success",
          text: "Reschedule request sent to your counselor for review.",
        });
        setRescheduleTarget(null);
        setNewSlotId("");
        setRescheduleReason("");
        await loadData();
      }
    } finally {
      setActionLoading(false);
    }
  }

  const rescheduleSlots = rescheduleTarget
    ? counselors.find((c) => c.id === rescheduleTarget.counselorId)?.availableSlots ?? []
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#173D78]">My Appointments</h1>
          <p className="text-sm text-[#62738C]">
            Track upcoming, pending, completed, and cancelled counseling sessions.
          </p>
        </div>
        <Link
          href="/student/book"
          className="inline-flex items-center gap-2 rounded-[10px] bg-[#173D78] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2457A6]"
        >
          <CalendarPlus className="h-4 w-4" />
          New Booking
        </Link>
      </div>

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      <div className="flex flex-wrap gap-2 border-b border-[#D7E1EF] pb-3">
        {(
          [
            { key: "UPCOMING", label: "Upcoming" },
            { key: "PENDING", label: "Pending Requests" },
            { key: "COMPLETED", label: "Completed" },
            { key: "CLOSED", label: "Cancelled / Rejected" },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-[10px] px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === item.key
                ? "bg-[#173D78] text-white"
                : "bg-white text-[#263449] border border-[#D7E1EF] hover:bg-[#E8F0FC]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Card>
          <CardContent className="p-6 text-sm text-[#62738C]">Loading appointments...</CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No appointments in this category"
          description="Use the tabs above or book a new session with a counselor."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((appt) => (
            <Card key={appt.id}>
              <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-heading text-base font-bold text-[#263449]">
                      {appt.counselor.user.fullName}
                    </h3>
                    <Badge tone={getStatusBadgeTone(appt.status)}>
                      {formatStatusLabel(appt.status)}
                    </Badge>
                    <Badge tone="navy">{appt.mode.replace("_", " ")}</Badge>
                  </div>
                  <p className="text-xs text-[#62738C]">{appt.counselor.title}</p>

                  <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-[#263449]">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-[#2457A6]" />
                      {formatDateOnly(appt.scheduledStart)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[#2457A6]" />
                      {formatTimeRange(appt.scheduledStart, appt.scheduledEnd)}
                    </span>
                  </div>

                  <p className="text-sm text-[#62738C]">{appt.reason}</p>

                  {appt.rejectionReason && (
                    <Alert tone="error" title="Rejection Reason">
                      {appt.rejectionReason}
                    </Alert>
                  )}
                  {appt.cancellationReason && (
                    <Alert tone="warning" title="Cancellation Reason">
                      {appt.cancellationReason}
                    </Alert>
                  )}
                  {appt.rescheduleReason && appt.status === "RESCHEDULE_REQUESTED" && (
                    <Alert tone="info" title="Reschedule Pending">
                      Reason: {appt.rescheduleReason}
                    </Alert>
                  )}
                </div>

                {["PENDING", "CONFIRMED", "RESCHEDULE_REQUESTED"].includes(appt.status) && (
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {["PENDING", "CONFIRMED"].includes(appt.status) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setRescheduleTarget(appt);
                          setNewSlotId("");
                          setRescheduleReason("");
                        }}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Reschedule
                      </Button>
                    )}
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        setCancelTarget(appt);
                        setCancelReason("");
                      }}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Appointment"
        description="Cancelling will release your reserved time slot. Please explain briefly why you need to cancel."
        confirmLabel="Confirm Cancellation"
        variant="danger"
        isLoading={actionLoading}
        onConfirm={submitCancel}
        onClose={() => setCancelTarget(null)}
      >
        <div>
          <label htmlFor="cancel-reason" className="mc-label">
            Cancellation Reason
          </label>
          <textarea
            id="cancel-reason"
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="e.g., Schedule conflict with lab exam..."
            className="mc-input"
          />
        </div>
      </ConfirmModal>

      <ConfirmModal
        open={Boolean(rescheduleTarget)}
        title="Request Reschedule"
        description="Choose a new open slot from your counselor's schedule. Your counselor will review and confirm the change."
        confirmLabel="Submit Reschedule Request"
        isLoading={actionLoading}
        onConfirm={submitReschedule}
        onClose={() => setRescheduleTarget(null)}
      >
        <div className="space-y-3">
          <div>
            <label htmlFor="new-slot" className="mc-label">
              Available Slots
            </label>
            {rescheduleSlots.length === 0 ? (
              <p className="text-xs text-[#62738C]">
                No alternative open slots are currently available for this counselor.
              </p>
            ) : (
              <select
                id="new-slot"
                value={newSlotId}
                onChange={(e) => setNewSlotId(e.target.value)}
                className="mc-input"
              >
                <option value="">Select a new slot...</option>
                {rescheduleSlots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {formatDateOnly(s.startTime)} · {formatTimeRange(s.startTime, s.endTime)} (
                    {s.mode})
                  </option>
                ))}
              </select>
            )}
          </div>
          <div>
            <label htmlFor="reschedule-reason" className="mc-label">
              Reason for Rescheduling
            </label>
            <textarea
              id="reschedule-reason"
              rows={2}
              value={rescheduleReason}
              onChange={(e) => setRescheduleReason(e.target.value)}
              placeholder="Briefly explain why you need to move this session..."
              className="mc-input"
            />
          </div>
        </div>
      </ConfirmModal>
    </div>
  );
}
