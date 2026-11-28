"use client";

import * as React from "react";
import { Save, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { formatDateTime } from "@/lib/utils";

interface RulesState {
  defaultDurationMinutes: number;
  minAdvanceBookingHours: number;
  cancellationCutoffHours: number;
  maxActiveBookingsPerStudent: number;
  allowAnonymousRequests: boolean;
  allowSameDayBooking: boolean;
  supportOfficeName: string;
  supportOfficeLocation: string;
  supportContactEmail: string;
  supportHours: string;
  emergencyNotice: string;
  emergencyContactLabel: string;
}

export function AdminRulesClient() {
  const [form, setForm] = React.useState<RulesState | null>(null);
  const [conflicts, setConflicts] = React.useState<
    Array<{ counselorName: string; slotA: string; slotB: string }>
  >([]);
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ tone: "success" | "error"; text: string } | null>(
    null
  );

  React.useEffect(() => {
    fetch("/api/admin/rules")
      .then((r) => r.json())
      .then((data) => {
        setForm(data.rules);
        setConflicts(data.slotConflicts ?? []);
      });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/rules", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "error", text: data.error ?? "Failed to update settings." });
      } else {
        setForm(data.rules);
        setFeedback({
          tone: "success",
          text: "Scheduling rules and public support configuration saved.",
        });
      }
    } finally {
      setSaving(false);
    }
  }

  if (!form) {
    return (
      <Card>
        <CardContent className="p-6 text-sm text-[#62738C]">Loading scheduling rules...</CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#173D78]">
          Scheduling Rules &amp; Institutional Settings
        </h1>
        <p className="text-sm text-[#62738C]">
          Configure booking policies, duration defaults, and verified campus support contacts.
        </p>
      </div>

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 space-y-6">
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Booking &amp; Availability Policies
              </h2>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mc-label">Default Session Duration (mins)</label>
                  <input
                    type="number"
                    min={15}
                    max={180}
                    value={form.defaultDurationMinutes}
                    onChange={(e) =>
                      setForm({ ...form, defaultDurationMinutes: Number(e.target.value) })
                    }
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Min Advance Notice (hours)</label>
                  <input
                    type="number"
                    min={0}
                    max={168}
                    value={form.minAdvanceBookingHours}
                    onChange={(e) =>
                      setForm({ ...form, minAdvanceBookingHours: Number(e.target.value) })
                    }
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Cancellation Cutoff (hours)</label>
                  <input
                    type="number"
                    min={0}
                    max={168}
                    value={form.cancellationCutoffHours}
                    onChange={(e) =>
                      setForm({ ...form, cancellationCutoffHours: Number(e.target.value) })
                    }
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Max Active Bookings / Student</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={form.maxActiveBookingsPerStudent}
                    onChange={(e) =>
                      setForm({ ...form, maxActiveBookingsPerStudent: Number(e.target.value) })
                    }
                    className="mc-input"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-[#263449]">
                <input
                  type="checkbox"
                  checked={form.allowSameDayBooking}
                  onChange={(e) => setForm({ ...form, allowSameDayBooking: e.target.checked })}
                />
                Allow same-day student bookings (when advance notice is met)
              </label>

              <label className="flex items-center gap-2 text-sm text-[#263449]">
                <input
                  type="checkbox"
                  checked={form.allowAnonymousRequests}
                  onChange={(e) => setForm({ ...form, allowAnonymousRequests: e.target.checked })}
                />
                Enable anonymous counseling request submissions
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Schedule Conflict Monitor
              </h2>
            </CardHeader>
            <CardContent>
              {conflicts.length === 0 ? (
                <p className="flex items-center gap-2 text-sm text-[#166534]">
                  <CheckCircle2 className="h-4 w-4" />
                  No overlapping counselor availability slots detected.
                </p>
              ) : (
                <ul className="space-y-2 text-xs text-[#991B1B]">
                  {conflicts.map((c, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" />
                      {c.counselorName}: {formatDateTime(c.slotA)} overlaps {formatDateTime(c.slotB)}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-6">
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Verified Campus Contact &amp; Emergency Configuration
              </h2>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="mc-label">Support Office Name</label>
                <input
                  required
                  value={form.supportOfficeName}
                  onChange={(e) => setForm({ ...form, supportOfficeName: e.target.value })}
                  className="mc-input"
                />
              </div>
              <div>
                <label className="mc-label">Office Location</label>
                <input
                  required
                  value={form.supportOfficeLocation}
                  onChange={(e) => setForm({ ...form, supportOfficeLocation: e.target.value })}
                  className="mc-input"
                />
              </div>
              <div>
                <label className="mc-label">Verified Contact Email</label>
                <input
                  required
                  value={form.supportContactEmail}
                  onChange={(e) => setForm({ ...form, supportContactEmail: e.target.value })}
                  className="mc-input"
                />
              </div>
              <div>
                <label className="mc-label">Service Hours</label>
                <input
                  required
                  value={form.supportHours}
                  onChange={(e) => setForm({ ...form, supportHours: e.target.value })}
                  className="mc-input"
                />
              </div>
              <div>
                <label className="mc-label">Emergency Contact Label (Verified)</label>
                <input
                  required
                  value={form.emergencyContactLabel}
                  onChange={(e) => setForm({ ...form, emergencyContactLabel: e.target.value })}
                  className="mc-input"
                />
              </div>
              <div>
                <label className="mc-label">Emergency &amp; Non-Diagnosis Scope Notice</label>
                <textarea
                  rows={3}
                  required
                  value={form.emergencyNotice}
                  onChange={(e) => setForm({ ...form, emergencyNotice: e.target.value })}
                  className="mc-input"
                />
              </div>

              <Button type="submit" className="w-full" isLoading={saving}>
                <Save className="h-4 w-4" />
                Save All Rules &amp; Contacts
              </Button>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
}
