"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, XCircle, Shield, ClipboardList, MessageSquare } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, formatStatusLabel, getStatusBadgeTone } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { ConfirmModal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime } from "@/lib/utils";

interface CounselorRequestRow {
  id: string;
  isAnonymous: boolean;
  anonymousCaseCode: string | null;
  studentLabel: string;
  studentMeta: string;
  topic: string;
  urgency: string;
  preferredMode: string;
  description: string;
  status: string;
  rejectionReason: string | null;
  counselorNotes: string | null;
  createdAt: string;
  appointment: {
    id: string;
    scheduledStart: string;
    scheduledEnd: string;
    status: string;
    mode: string;
  } | null;
}

export function CounselorRequestsClient() {
  const [requests, setRequests] = React.useState<CounselorRequestRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [filter, setFilter] = React.useState<"ACTIVE" | "ALL">("ACTIVE");
  const [feedback, setFeedback] = React.useState<{ tone: "success" | "error"; text: string } | null>(
    null
  );
  const [rejectTarget, setRejectTarget] = React.useState<CounselorRequestRow | null>(null);
  const [rejectReason, setRejectReason] = React.useState("");
  const [closeTarget, setCloseTarget] = React.useState<CounselorRequestRow | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const loadRequests = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/counselor/requests");
      const data = await res.json();
      setRequests(data.requests ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  async function handleAction(
    id: string,
    action: "accept" | "reject" | "in_review" | "close",
    reason?: string
  ) {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch("/api/counselor/requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "error", text: data.error ?? "Action failed." });
      } else {
        setFeedback({
          tone: "success",
          text: `Request updated (${action.replace("_", " ")}).`,
        });
        setRejectTarget(null);
        setRejectReason("");
        setCloseTarget(null);
        await loadRequests();
      }
    } finally {
      setBusyId(null);
    }
  }

  const visible =
    filter === "ACTIVE"
      ? requests.filter((r) => ["PENDING", "IN_REVIEW"].includes(r.status))
      : requests;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#173D78]">Counseling Requests</h1>
          <p className="text-sm text-[#62738C]">
            Review assigned appointment requests and anonymous student support cases.
          </p>
        </div>
        <div className="flex gap-2">
          {(["ACTIVE", "ALL"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-[10px] px-3.5 py-2 text-xs font-semibold ${
                filter === key
                  ? "bg-[#173D78] text-white"
                  : "border border-[#D7E1EF] bg-white text-[#263449] hover:bg-[#E8F0FC]"
              }`}
            >
              {key === "ACTIVE" ? "Pending & In Review" : "All Requests"}
            </button>
          ))}
        </div>
      </div>

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      {loading ? (
        <Card>
          <CardContent className="p-6 text-sm text-[#62738C]">Loading requests...</CardContent>
        </Card>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No requests in this view"
          description="Assigned student and anonymous counseling requests appear here."
        />
      ) : (
        <div className="space-y-4">
          {visible.map((req) => (
            <Card key={req.id}>
              <CardContent className="space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {req.isAnonymous && <Shield className="h-4 w-4 text-[#173D78]" />}
                      <h3 className="font-heading text-base font-bold text-[#263449]">
                        {req.studentLabel}
                      </h3>
                      <Badge tone={getStatusBadgeTone(req.status)}>
                        {formatStatusLabel(req.status)}
                      </Badge>
                      <Badge tone={getStatusBadgeTone(req.urgency)}>{req.urgency}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-[#62738C]">
                      {req.studentMeta} · Submitted {formatDateTime(req.createdAt)}
                    </p>
                  </div>

                  {["PENDING", "IN_REVIEW", "ACCEPTED"].includes(req.status) && (
                    <div className="flex flex-wrap gap-2">
                      {["PENDING", "IN_REVIEW"].includes(req.status) && (
                        <>
                          <Button
                            size="sm"
                            isLoading={busyId === req.id}
                            onClick={() => handleAction(req.id, "accept")}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Accept
                          </Button>
                          {req.status === "PENDING" && (
                            <Button
                              variant="secondary"
                              size="sm"
                              isLoading={busyId === req.id}
                              onClick={() => handleAction(req.id, "in_review")}
                            >
                              Mark In Review
                            </Button>
                          )}
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={busyId === req.id}
                            onClick={() => {
                              setRejectTarget(req);
                              setRejectReason("");
                            }}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </Button>
                        </>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busyId === req.id}
                        onClick={() => setCloseTarget(req)}
                      >
                        Close
                      </Button>
                    </div>
                  )}
                </div>

                <div className="rounded-[10px] border border-[#D7E1EF] bg-[#F4F7FC] p-3.5 text-sm">
                  <p className="font-semibold text-[#263449]">{req.topic}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#62738C]">{req.description}</p>
                  {req.appointment && (
                    <p className="mt-2 text-xs font-medium text-[#173D78]">
                      Requested Slot: {formatDateTime(req.appointment.scheduledStart)} (
                      {req.appointment.mode.replace("_", " ")})
                    </p>
                  )}
                </div>

                {req.isAnonymous && (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-[#62738C]">
                      Anonymous communication is available in your Messages inbox.
                    </span>
                    <Link
                      href="/counselor/messages"
                      className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#E8F0FC] px-3 py-1.5 text-xs font-medium text-[#173D78] hover:bg-[#D8E5F8]"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Respond Anonymously
                    </Link>
                  </div>
                )}

                {req.rejectionReason && (
                  <Alert tone="error" title="Rejection Reason">
                    {req.rejectionReason}
                  </Alert>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(rejectTarget)}
        title="Reject Counseling Request"
        description="Please provide a respectful, clear reason (for example, schedule conflict or referral suggestion)."
        confirmLabel="Confirm Rejection"
        variant="danger"
        isLoading={Boolean(busyId)}
        onConfirm={() => {
          if (rejectTarget) handleAction(rejectTarget.id, "reject", rejectReason);
        }}
        onClose={() => setRejectTarget(null)}
      >
        <div>
          <label htmlFor="reject-reason" className="mc-label">
            Rejection Reason
          </label>
          <textarea
            id="reject-reason"
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Explain why this request cannot be accommodated..."
            className="mc-input"
          />
        </div>
      </ConfirmModal>
      <ConfirmModal
        open={Boolean(closeTarget)}
        title="Close Counseling Request"
        description="Are you sure you want to close this counseling request? Closed requests are moved out of the active queue."
        confirmLabel="Close Request"
        isLoading={Boolean(busyId)}
        onConfirm={() => {
          if (closeTarget) handleAction(closeTarget.id, "close");
        }}
        onClose={() => setCloseTarget(null)}
      />
    </div>
  );
}
