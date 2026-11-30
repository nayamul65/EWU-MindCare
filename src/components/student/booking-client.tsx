"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Clock, Star, CheckCircle2, Search } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateOnly, formatTimeRange } from "@/lib/utils";

interface SlotItem {
  id: string;
  startTime: string;
  endTime: string;
  mode: string;
}

interface ReviewItem {
  id: string;
  rating: number;
  comment: string;
  authorName: string;
  createdAt: string;
}

interface CounselorItem {
  id: string;
  fullName: string;
  title: string;
  specialization: string;
  bio: string;
  qualifications: string | null;
  languages: string;
  yearsExperience: number;
  avatarUrl: string | null;
  officeLocation: string | null;
  isAcceptingNew: boolean;
  averageRating: number | null;
  reviewCount: number;
  recentReviews?: ReviewItem[];
  availableSlots: SlotItem[];
}

export function BookingClient() {
  const router = useRouter();
  const [counselors, setCounselors] = React.useState<CounselorItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [selectedCounselorId, setSelectedCounselorId] = React.useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = React.useState<string>("");
  const [mode, setMode] = React.useState<"IN_PERSON" | "ONLINE">("ONLINE");
  const [reason, setReason] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  const loadCounselors = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/student/counselors");
      const data = await res.json();
      setCounselors(data.counselors ?? []);
      if (data.counselors?.length > 0) {
        setSelectedCounselorId((prev) => prev ?? data.counselors[0].id);
      }
    } catch {
      setError("Failed to load available counselors.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadCounselors();
  }, [loadCounselors]);

  const filtered = counselors.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.fullName.toLowerCase().includes(q) ||
      c.specialization.toLowerCase().includes(q) ||
      c.title.toLowerCase().includes(q)
    );
  });

  const selectedCounselor =
    counselors.find((c) => c.id === selectedCounselorId) ?? filtered[0] ?? null;

  const selectedSlot = selectedCounselor?.availableSlots.find((s) => s.id === selectedSlotId);

  React.useEffect(() => {
    if (selectedSlot) {
      if (selectedSlot.mode === "IN_PERSON") setMode("IN_PERSON");
      else if (selectedSlot.mode === "ONLINE") setMode("ONLINE");
    }
  }, [selectedSlot]);

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCounselor || !selectedSlotId) {
      setError("Please select a counselor and an available time slot.");
      return;
    }
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/student/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          counselorId: selectedCounselor.id,
          slotId: selectedSlotId,
          mode,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not book this slot.");
        return;
      }

      setSuccessMsg(
        "Your appointment request has been submitted and is pending counselor confirmation."
      );
      setReason("");
      setSelectedSlotId("");
      await loadCounselors();
      router.refresh();
    } catch {
      setError("Network error while submitting booking request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#173D78]">Book an Appointment</h1>
        <p className="text-sm text-[#62738C]">
          Choose a counselor, inspect their open availability slots, and submit a confidential
          request.
        </p>
      </div>

      {error && <Alert tone="error">{error}</Alert>}
      {successMsg && (
        <Alert tone="success" title="Request Submitted">
          {successMsg}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Counselor Selection List */}
        <div className="space-y-4 lg:col-span-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#62738C]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by counselor name or specialization..."
              className="mc-input pl-9"
            />
          </div>

          {loading ? (
            <Card>
              <CardContent className="p-6 text-sm text-[#62738C]">
                Loading counselor directory...
              </CardContent>
            </Card>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching counselors"
              description="Try clearing your search filter."
            />
          ) : (
            <div className="space-y-3">
              {filtered.map((c) => {
                const isSelected = selectedCounselor?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedCounselorId(c.id);
                      setSelectedSlotId("");
                      setError(null);
                    }}
                    className={`w-full rounded-[12px] border p-4 text-left transition-colors ${
                      isSelected
                        ? "border-[#173D78] bg-[#E8F0FC]/60"
                        : "border-[#D7E1EF] bg-white hover:bg-[#F4F7FC]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={c.avatarUrl || "/avatars/counselor-farhana.svg"}
                        alt={c.fullName}
                        className="h-12 w-12 rounded-[10px] border border-[#D7E1EF] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-heading text-sm font-bold text-[#263449]">
                            {c.fullName}
                          </p>
                          {c.averageRating && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#173D78]">
                              <Star className="h-3.5 w-3.5" />
                              {c.averageRating}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-medium text-[#2457A6]">{c.title}</p>
                        <p className="mt-1 text-xs text-[#62738C]">{c.specialization}</p>
                        <div className="mt-2 flex items-center gap-2">
                          <Badge tone={c.availableSlots.length > 0 ? "success" : "neutral"}>
                            {c.availableSlots.length} open slot(s)
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Counselor Profile & Slot Selection Form */}
        <div className="lg:col-span-7">
          {selectedCounselor ? (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-lg font-bold text-[#173D78]">
                      {selectedCounselor.fullName}
                    </h2>
                    <p className="text-xs font-medium text-[#2457A6]">
                      {selectedCounselor.title} · {selectedCounselor.yearsExperience} yrs experience
                    </p>
                  </div>
                  <Badge tone={selectedCounselor.isAcceptingNew ? "success" : "warning"}>
                    {selectedCounselor.isAcceptingNew ? "Accepting Bookings" : "Waitlist"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-sm leading-relaxed text-[#62738C]">{selectedCounselor.bio}</p>

                <div className="grid gap-3 rounded-[10px] border border-[#D7E1EF] bg-[#F4F7FC] p-3.5 text-xs text-[#263449] sm:grid-cols-2">
                  <div>
                    <span className="font-semibold">Specialization:</span>{" "}
                    {selectedCounselor.specialization}
                  </div>
                  <div>
                    <span className="font-semibold">Languages:</span> {selectedCounselor.languages}
                  </div>
                  {selectedCounselor.qualifications && (
                    <div className="sm:col-span-2">
                      <span className="font-semibold">Qualifications:</span>{" "}
                      {selectedCounselor.qualifications}
                    </div>
                  )}
                </div>

                {selectedCounselor.recentReviews && selectedCounselor.recentReviews.length > 0 && (
                  <div className="space-y-2 rounded-[10px] border border-[#D7E1EF] bg-[#F4F7FC] p-3.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#263449]">
                        Recent Student Feedback ({selectedCounselor.reviewCount} total)
                      </p>
                      {selectedCounselor.averageRating !== null && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#173D78]">
                          <Star className="h-3.5 w-3.5 text-[#2457A6]" />
                          {selectedCounselor.averageRating} / 5
                        </span>
                      )}
                    </div>
                    <div className="space-y-2">
                      {selectedCounselor.recentReviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="rounded-[8px] border border-[#D7E1EF] bg-white p-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between font-medium text-[#173D78]">
                            <span>{rev.authorName}</span>
                            <span>{rev.rating}/5</span>
                          </div>
                          <p className="mt-1 text-[#62738C]">{rev.comment}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <form onSubmit={handleBook} className="space-y-5">
                  <div>
                    <label className="mc-label">1. Select an Available Date &amp; Time</label>
                    {selectedCounselor.availableSlots.length === 0 ? (
                      <Alert tone="warning">
                        This counselor has no open slots meeting advance notice rules right now.
                      </Alert>
                    ) : (
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {selectedCounselor.availableSlots.map((slot) => {
                          const active = selectedSlotId === slot.id;
                          return (
                            <button
                              key={slot.id}
                              type="button"
                              onClick={() => setSelectedSlotId(slot.id)}
                              className={`flex flex-col rounded-[10px] border p-3 text-left transition-colors ${
                                active
                                  ? "border-[#173D78] bg-[#E8F0FC] text-[#173D78]"
                                  : "border-[#D7E1EF] bg-white hover:bg-[#F4F7FC]"
                              }`}
                            >
                              <span className="text-xs font-semibold">
                                {formatDateOnly(slot.startTime)}
                              </span>
                              <span className="mt-1 flex items-center gap-1.5 text-xs text-[#62738C]">
                                <Clock className="h-3.5 w-3.5 text-[#2457A6]" />
                                {formatTimeRange(slot.startTime, slot.endTime)}
                              </span>
                              <span className="mt-1.5 text-[11px] font-medium text-[#2457A6]">
                                Mode: {slot.mode.replace("_", " ")}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="mc-label">2. Preferred Session Mode</label>
                    <div className="grid grid-cols-2 gap-3">
                      {(["ONLINE", "IN_PERSON"] as const).map((option) => {
                        const disabledBySlot =
                          selectedSlot && selectedSlot.mode !== "EITHER" && selectedSlot.mode !== option;
                        return (
                          <button
                            key={option}
                            type="button"
                            disabled={Boolean(disabledBySlot)}
                            onClick={() => setMode(option)}
                            className={`rounded-[10px] border px-4 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                              mode === option
                                ? "border-[#173D78] bg-[#173D78] text-white"
                                : "border-[#D7E1EF] bg-white text-[#263449] hover:bg-[#E8F0FC]"
                            }`}
                          >
                            {option === "ONLINE" ? "Online Session" : "In-Person (Campus)"}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reason" className="mc-label">
                      3. What would you like to discuss?
                    </label>
                    <textarea
                      id="reason"
                      rows={3}
                      required
                      minLength={10}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Briefly describe your goals or concerns for this session..."
                      className="mc-input"
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={!selectedSlotId || !selectedCounselor.isAcceptingNew}
                    isLoading={submitting}
                  >
                    <CalendarPlus className="h-4 w-4" />
                    Submit Appointment Request
                  </Button>
                </form>

                {successMsg && (
                  <div className="flex items-center gap-2 text-xs font-medium text-[#166534]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>View status anytime under My Appointments.</span>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
