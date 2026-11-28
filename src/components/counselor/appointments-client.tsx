"use client";

import * as React from "react";
import { CalendarDays, CheckCircle2, Clock, XCircle, RefreshCw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, formatStatusLabel, getStatusBadgeTone } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { ConfirmModal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateOnly, formatDateTime, formatTimeRange } from "@/lib/utils";

interface CounselorAppointmentRow {
  id: string;
  scheduledStart: string;
  scheduledEnd: string;
  mode: string;
  status: string;
  reason: string;
  rescheduleReason: string | null;
  cancellationReason: string | null;
  student: {
    studentIdNumber: string;
    department: string | null;
    user: { fullName: string };
  };
  rescheduleRequestedSlot: {
    id: string;
    startTime: string;
    endTime: string;
  } | null;
}

export function CounselorAppointmentsClient() {
  const [appointments, setAppointments] = React.useState<CounselorAppointmentRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [feedback, setFeedback] = React.useState<{ tone: "success" | "error"; text: string } | null>(
    null
  );
  const [cancelTarget, setCancelTarget] = React.useState<CounselorAppointmentRow | null>(null);
  const [cancelReason, setCancelReason] = React.useState("");
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/counselor/appointments");
      const data = await res.json();
      setAppointments(data.appointments ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  async function runAction(
    id: string,
    action: "confirm" | "complete" | "cancel" | "approve_reschedule" | "decline_reschedule",
    reason?: string
  ) {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch("/api/counselor/appointments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "error", text: data.error ?? "Action failed." });
      } else {
        setFeedback({ tone: "success", text: "Appointment updated." });
        setCancelTarget(null);
        setCancelReason("");
        await loadData();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#173D78]">Appointment Management</h1>
        <p className="text-sm text-[#62738C]">
          Confirm pending sessions, handle reschedules, and mark completed sessions.
        </p>
      </div>

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      {loading ? (
        <Card>
          <CardContent className="p-6 text-sm text-[#62738C]">Loading appointments...</CardContent>
        </Card>
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No appointments found"
          description="Student bookings assigned to your schedule will appear here."
        />
      ) : (
        <div className="space-y-4">
          {appointments.map((appt) => (
            <Card key={appt.id}>
              <CardContent className="space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading text-base font-bold text-[#263449]">
                        {appt.student.user.fullName}
                      </h3>
                      <Badge tone={getStatusBadgeTone(appt.status)}>
                        {formatStatusLabel(appt.status)}
                      </Badge>
                      <Badge tone="navy">{appt.mode.replace("_", " ")}</Badge>
                    </div>
                    <p className="text-xs text-[#62738C]">
                      ID: {appt.student.studentIdNumber} · {appt.student.department ?? "EWU"}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {appt.status === "PENDING" && (
                      <Button
                        size="sm"
                        isLoading={busyId === appt.id}
                        onClick={() => runAction(appt.id, "confirm")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirm
                      </Button>
                    )}
                    {appt.status === "RESCHEDULE_REQUESTED" && (
                      <>
                        <Button
                          size="sm"
                          isLoading={busyId === appt.id}
                          onClick={() => runAction(appt.id, "approve_reschedule")}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Approve Reschedule
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          isLoading={busyId === appt.id}
                          onClick={() => runAction(appt.id, "decline_reschedule")}
                        >
                          Decline Move
                        </Button>
                      </>
                    )}
                    {["CONFIRMED", "PENDING"].includes(appt.status) && (
                      <Button
                        variant="secondary"
                        size="sm"
                        isLoading={busyId === appt.id}
                        onClick={() => runAction(appt.id, "complete")}
                      >
                        Mark Completed
                      </Button>
                    )}
                    {["PENDING", "CONFIRMED", "RESCHEDULE_REQUESTED"].includes(appt.status) && (
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={busyId === appt.id}
                        onClick={() => {
                          setCancelTarget(appt);
                          setCancelReason("");
                        }}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 text-xs font-medium text-[#263449]">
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

                {appt.status === "RESCHEDULE_REQUESTED" && appt.rescheduleRequestedSlot && (
                  <Alert tone="info" title="Requested New Slot">
                    {formatDateTime(appt.rescheduleRequestedSlot.startTime)} —{" "}
                    {appt.rescheduleReason}
                  </Alert>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Appointment"
        description="Cancelling will release the booked slot and notify the student."
        confirmLabel="Cancel Appointment"
        variant="danger"
        isLoading={Boolean(busyId)}
        onConfirm={() => {
          if (cancelTarget) runAction(cancelTarget.id, "cancel", cancelReason);
        }}
        onClose={() => setCancelTarget(null)}
      >
        <div>
          <label htmlFor="c-cancel-reason" className="mc-label">
            Cancellation Reason
          </label>
          <textarea
            id="c-cancel-reason"
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            className="mc-input"
          />
        </div>
      </ConfirmModal>
    </div>
  );
}
