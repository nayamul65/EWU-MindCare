"use client";

import * as React from "react";
import { Star, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { ConfirmModal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateOnly } from "@/lib/utils";

interface EligibleAppointment {
  id: string;
  scheduledStart: string;
  mode: string;
  counselor: { user: { fullName: string } };
}

interface ReviewRow {
  id: string;
  rating: number;
  comment: string;
  isAnonymousDisplay: boolean;
  createdAt: string;
  counselor: { user: { fullName: string } };
  appointment: { scheduledStart: string; mode: string };
}

export function StudentReviewsClient() {
  const [reviews, setReviews] = React.useState<ReviewRow[]>([]);
  const [eligible, setEligible] = React.useState<EligibleAppointment[]>([]);
  const [appointmentId, setAppointmentId] = React.useState("");
  const [rating, setRating] = React.useState(5);
  const [comment, setComment] = React.useState("");
  const [isAnonymousDisplay, setIsAnonymousDisplay] = React.useState(true);
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<ReviewRow | null>(null);
  const [feedback, setFeedback] = React.useState<{ tone: "success" | "error"; text: string } | null>(
    null
  );

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/student/reviews");
      const data = await res.json();
      setReviews(data.reviews ?? []);
      setEligible(data.eligibleAppointments ?? []);
      if (data.eligibleAppointments?.[0]) {
        setAppointmentId(data.eligibleAppointments[0].id);
      } else {
        setAppointmentId("");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!appointmentId) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/student/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appointmentId, rating, comment, isAnonymousDisplay }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "error", text: data.error ?? "Failed to submit review." });
      } else {
        setFeedback({ tone: "success", text: "Thank you. Your feedback has been saved." });
        setComment("");
        await loadData();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/student/reviews?id=${encodeURIComponent(deleteTarget.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setFeedback({ tone: "success", text: "Review deleted." });
      setDeleteTarget(null);
      await loadData();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#173D78]">Session Reviews</h1>
        <p className="text-sm text-[#62738C]">
          Share confidential feedback on completed counseling sessions.
        </p>
      </div>

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Submit Feedback
              </h2>
            </CardHeader>
            <CardContent>
              {eligible.length === 0 ? (
                <p className="text-sm text-[#62738C]">
                  You have no completed appointments awaiting a review right now.
                </p>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="review-appt" className="mc-label">
                      Completed Session
                    </label>
                    <select
                      id="review-appt"
                      value={appointmentId}
                      onChange={(e) => setAppointmentId(e.target.value)}
                      className="mc-input"
                    >
                      {eligible.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.counselor.user.fullName} — {formatDateOnly(a.scheduledStart)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mc-label">Rating</label>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setRating(num)}
                          className={`inline-flex items-center gap-1 rounded-[10px] border px-3 py-2 text-xs font-semibold ${
                            rating >= num
                              ? "border-[#173D78] bg-[#E8F0FC] text-[#173D78]"
                              : "border-[#D7E1EF] bg-white text-[#62738C]"
                          }`}
                        >
                          <Star className="h-3.5 w-3.5" />
                          {num}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="review-comment" className="mc-label">
                      Written Review
                    </label>
                    <textarea
                      id="review-comment"
                      rows={3}
                      required
                      minLength={5}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="How was your counseling experience?"
                      className="mc-input"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs text-[#263449]">
                    <input
                      type="checkbox"
                      checked={isAnonymousDisplay}
                      onChange={(e) => setIsAnonymousDisplay(e.target.checked)}
                    />
                    Hide my name when computing counselor feedback summaries
                  </label>

                  <Button type="submit" className="w-full" isLoading={submitting}>
                    Submit Review
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-7">
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Your Submitted Reviews ({reviews.length})
              </h2>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-sm text-[#62738C]">Loading reviews...</p>
              ) : reviews.length === 0 ? (
                <EmptyState
                  icon={Star}
                  title="No reviews submitted"
                  description="Once you complete a session, your submitted feedback will appear here."
                />
              ) : (
                <div className="space-y-3">
                  {reviews.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-[10px] border border-[#D7E1EF] bg-[#F4F7FC] p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#263449]">
                            {r.counselor.user.fullName}
                          </p>
                          <p className="text-xs text-[#62738C]">
                            Session on {formatDateOnly(r.appointment.scheduledStart)} · Rating:{" "}
                            {r.rating}/5
                          </p>
                        </div>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setDeleteTarget(r)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </Button>
                      </div>
                      <p className="text-sm text-[#263449]">{r.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Review"
        description="Are you sure you want to permanently remove this review?"
        confirmLabel="Delete Review"
        variant="danger"
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
