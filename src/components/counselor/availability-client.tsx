"use client";

import * as React from "react";
import { Clock, Plus, Trash2, Pencil } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { ConfirmModal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateOnly, formatTimeRange } from "@/lib/utils";

interface AvailabilitySlotRow {
  id: string;
  startTime: string;
  endTime: string;
  mode: "IN_PERSON" | "ONLINE" | "EITHER";
  isBooked: boolean;
  isActive: boolean;
}

export function CounselorAvailabilityClient({
  defaultDurationMinutes,
}: {
  defaultDurationMinutes: number;
}) {
  const [slots, setSlots] = React.useState<AvailabilitySlotRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [date, setDate] = React.useState("");
  const [startTimeStr, setStartTimeStr] = React.useState("10:00");
  const [duration, setDuration] = React.useState(defaultDurationMinutes);
  const [mode, setMode] = React.useState<"IN_PERSON" | "ONLINE" | "EITHER">("EITHER");
  const [creating, setCreating] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ tone: "success" | "error"; text: string } | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = React.useState<AvailabilitySlotRow | null>(null);
  const [editTarget, setEditTarget] = React.useState<AvailabilitySlotRow | null>(null);
  const [editMode, setEditMode] = React.useState<"IN_PERSON" | "ONLINE" | "EITHER">("EITHER");

  const loadSlots = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/counselor/availability");
      const data = await res.json();
      setSlots(data.slots ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadSlots();
  }, [loadSlots]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!date || !startTimeStr) return;
    setCreating(true);
    setFeedback(null);
    try {
      const start = new Date(`${date}T${startTimeStr}:00`);
      const end = new Date(start.getTime() + duration * 60 * 1000);
      const res = await fetch("/api/counselor/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startTime: start.toISOString(),
          endTime: end.toISOString(),
          mode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "error", text: data.error ?? "Unable to create slot." });
      } else {
        setFeedback({ tone: "success", text: "Availability slot added." });
        await loadSlots();
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/counselor/availability?id=${encodeURIComponent(deleteTarget.id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ tone: "error", text: data.error ?? "Delete failed." });
    } else {
      setFeedback({ tone: "success", text: "Slot removed." });
      setDeleteTarget(null);
      await loadSlots();
    }
  }

  async function handleEditSave() {
    if (!editTarget) return;
    const res = await fetch("/api/counselor/availability", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: editTarget.id, mode: editMode }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ tone: "error", text: data.error ?? "Update failed." });
    } else {
      setFeedback({ tone: "success", text: "Slot mode updated." });
      setEditTarget(null);
      await loadSlots();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#173D78]">Availability Management</h1>
        <p className="text-sm text-[#62738C]">
          Publish open counseling slots, edit unbooked times, and prevent overlapping schedules.
        </p>
      </div>

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Add Available Time Slot
              </h2>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label htmlFor="slot-date" className="mc-label">
                    Date
                  </label>
                  <input
                    id="slot-date"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="mc-input"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="slot-start" className="mc-label">
                      Start Time
                    </label>
                    <input
                      id="slot-start"
                      type="time"
                      required
                      value={startTimeStr}
                      onChange={(e) => setStartTimeStr(e.target.value)}
                      className="mc-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="slot-duration" className="mc-label">
                      Duration (mins)
                    </label>
                    <input
                      id="slot-duration"
                      type="number"
                      min={15}
                      max={180}
                      required
                      value={duration}
                      onChange={(e) => setDuration(Number(e.target.value))}
                      className="mc-input"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="slot-mode" className="mc-label">
                    Session Mode
                  </label>
                  <select
                    id="slot-mode"
                    value={mode}
                    onChange={(e) =>
                      setMode(e.target.value as "IN_PERSON" | "ONLINE" | "EITHER")
                    }
                    className="mc-input"
                  >
                    <option value="EITHER">Either Online or In-Person</option>
                    <option value="ONLINE">Online Only</option>
                    <option value="IN_PERSON">In-Person Only</option>
                  </select>
                </div>
                <Button type="submit" className="w-full" isLoading={creating}>
                  <Plus className="h-4 w-4" />
                  Add Slot
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-7">
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Your Published Slots ({slots.length})
              </h2>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-sm text-[#62738C]">Loading availability...</p>
              ) : slots.length === 0 ? (
                <EmptyState
                  icon={Clock}
                  title="No availability slots published"
                  description="Add dates and time slots on the left so students can book appointments."
                />
              ) : (
                <div className="space-y-3">
                  {slots.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#D7E1EF] bg-[#F4F7FC] p-3.5"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#263449]">
                          {formatDateOnly(slot.startTime)}
                        </p>
                        <p className="text-xs text-[#62738C]">
                          {formatTimeRange(slot.startTime, slot.endTime)} · Mode:{" "}
                          {slot.mode.replace("_", " ")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={slot.isBooked ? "warning" : "success"}>
                          {slot.isBooked ? "Booked" : "Open"}
                        </Badge>
                        {!slot.isBooked && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditTarget(slot);
                                setEditMode(slot.mode);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => setDeleteTarget(slot)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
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
        title="Remove Availability Slot"
        description="Are you sure you want to remove this open time slot?"
        confirmLabel="Remove Slot"
        variant="danger"
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <ConfirmModal
        open={Boolean(editTarget)}
        title="Edit Slot Mode"
        description="Update the allowed session mode for this unbooked slot."
        confirmLabel="Save Mode"
        onConfirm={handleEditSave}
        onClose={() => setEditTarget(null)}
      >
        <select
          value={editMode}
          onChange={(e) => setEditMode(e.target.value as "IN_PERSON" | "ONLINE" | "EITHER")}
          className="mc-input"
        >
          <option value="EITHER">Either Online or In-Person</option>
          <option value="ONLINE">Online Only</option>
          <option value="IN_PERSON">In-Person Only</option>
        </select>
      </ConfirmModal>
    </div>
  );
}
