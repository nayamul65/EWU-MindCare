"use client";

import * as React from "react";
import { UserPlus, Pencil, UserX, UserCheck } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { ConfirmModal } from "@/components/ui/modal";

interface CounselorRow {
  id: string;
  fullName: string;
  email: string;
  isActive: boolean;
  counselorProfile: {
    id: string;
    title: string;
    specialization: string;
    bio: string;
    officeLocation: string | null;
    isAcceptingNew: boolean;
    _count: { appointments: number; availabilitySlots: number };
  } | null;
}

export function AdminCounselorsClient() {
  const [counselors, setCounselors] = React.useState<CounselorRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [feedback, setFeedback] = React.useState<{ tone: "success" | "error"; text: string } | null>(
    null
  );

  const [createForm, setCreateForm] = React.useState({
    fullName: "",
    email: "",
    password: "",
    title: "",
    specialization: "",
    bio: "",
    officeLocation: "",
  });
  const [creating, setCreating] = React.useState(false);

  const [toggleTarget, setToggleTarget] = React.useState<CounselorRow | null>(null);
  const [editTarget, setEditTarget] = React.useState<CounselorRow | null>(null);
  const [editForm, setEditForm] = React.useState({
    fullName: "",
    title: "",
    specialization: "",
    bio: "",
    officeLocation: "",
    isAcceptingNew: true,
  });

  const loadCounselors = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/counselors");
      const data = await res.json();
      setCounselors(data.counselors ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadCounselors();
  }, [loadCounselors]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/counselors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "error", text: data.error ?? "Failed to create counselor." });
      } else {
        setFeedback({ tone: "success", text: `Provisioned counselor account for ${data.counselor.fullName}.` });
        setCreateForm({
          fullName: "",
          email: "",
          password: "",
          title: "",
          specialization: "",
          bio: "",
          officeLocation: "",
        });
        await loadCounselors();
      }
    } finally {
      setCreating(false);
    }
  }

  async function confirmToggle() {
    if (!toggleTarget) return;
    const res = await fetch("/api/admin/counselors", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: toggleTarget.id, action: "toggle_active" }),
    });
    const data = await res.json();
    if (res.ok) {
      setFeedback({
        tone: "success",
        text: `Counselor account ${data.isActive ? "activated" : "deactivated"}.`,
      });
      setToggleTarget(null);
      await loadCounselors();
    }
  }

  async function saveEdit() {
    if (!editTarget) return;
    const res = await fetch("/api/admin/counselors", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: editTarget.id, action: "edit", ...editForm }),
    });
    if (res.ok) {
      setFeedback({ tone: "success", text: "Counselor profile updated." });
      setEditTarget(null);
      await loadCounselors();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#173D78]">Counselor Management</h1>
        <p className="text-sm text-[#62738C]">
          Provision counselor accounts, manage specializations, and control active directory status.
        </p>
      </div>

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Add Counselor Account
              </h2>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-3.5">
                <div>
                  <label className="mc-label">Full Name</label>
                  <input
                    required
                    value={createForm.fullName}
                    onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Email Address</label>
                  <input
                    type="email"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Initial Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Professional Title</label>
                  <input
                    required
                    value={createForm.title}
                    onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                    placeholder="e.g., Counseling Psychologist"
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Specialization</label>
                  <input
                    required
                    value={createForm.specialization}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, specialization: e.target.value })
                    }
                    placeholder="e.g., Stress, Anxiety & Academic Balance"
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Office Location (Optional)</label>
                  <input
                    value={createForm.officeLocation}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, officeLocation: e.target.value })
                    }
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Biography</label>
                  <textarea
                    rows={3}
                    required
                    minLength={20}
                    value={createForm.bio}
                    onChange={(e) => setCreateForm({ ...createForm, bio: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <Button type="submit" className="w-full" isLoading={creating}>
                  <UserPlus className="h-4 w-4" />
                  Provision Counselor
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {loading ? (
            <Card>
              <CardContent className="p-6 text-sm text-[#62738C]">Loading counselors...</CardContent>
            </Card>
          ) : (
            counselors.map((c) => (
              <Card key={c.id}>
                <CardContent className="space-y-3 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-heading text-base font-bold text-[#263449]">
                          {c.fullName}
                        </h3>
                        <Badge tone={c.isActive ? "success" : "danger"}>
                          {c.isActive ? "Active" : "Deactivated"}
                        </Badge>
                      </div>
                      <p className="text-xs font-medium text-[#2457A6]">
                        {c.counselorProfile?.title} · {c.email}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditTarget(c);
                          setEditForm({
                            fullName: c.fullName,
                            title: c.counselorProfile?.title ?? "",
                            specialization: c.counselorProfile?.specialization ?? "",
                            bio: c.counselorProfile?.bio ?? "",
                            officeLocation: c.counselorProfile?.officeLocation ?? "",
                            isAcceptingNew: c.counselorProfile?.isAcceptingNew ?? true,
                          });
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant={c.isActive ? "danger" : "secondary"}
                        size="sm"
                        onClick={() => setToggleTarget(c)}
                      >
                        {c.isActive ? (
                          <>
                            <UserX className="h-3.5 w-3.5" />
                            Deactivate
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5" />
                            Activate
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-[#173D78]">
                    {c.counselorProfile?.specialization}
                  </p>
                  <p className="text-xs text-[#62738C]">{c.counselorProfile?.bio}</p>
                  <div className="flex flex-wrap gap-4 text-xs text-[#62738C]">
                    <span>Sessions: {c.counselorProfile?._count.appointments ?? 0}</span>
                    <span>Published Slots: {c.counselorProfile?._count.availabilitySlots ?? 0}</span>
                    <span>
                      Accepting New: {c.counselorProfile?.isAcceptingNew ? "Yes" : "No"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(toggleTarget)}
        title={toggleTarget?.isActive ? "Deactivate Counselor" : "Activate Counselor"}
        description={`Confirm changing active status for ${toggleTarget?.fullName}.`}
        confirmLabel={toggleTarget?.isActive ? "Deactivate" : "Activate"}
        variant={toggleTarget?.isActive ? "danger" : "primary"}
        onConfirm={confirmToggle}
        onClose={() => setToggleTarget(null)}
      />

      <ConfirmModal
        open={Boolean(editTarget)}
        title="Edit Counselor Profile"
        description="Update counselor title, specialization, or biography."
        confirmLabel="Save Changes"
        onConfirm={saveEdit}
        onClose={() => setEditTarget(null)}
      >
        <div className="space-y-3">
          <div>
            <label className="mc-label">Full Name</label>
            <input
              value={editForm.fullName}
              onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
              className="mc-input"
            />
          </div>
          <div>
            <label className="mc-label">Title</label>
            <input
              value={editForm.title}
              onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              className="mc-input"
            />
          </div>
          <div>
            <label className="mc-label">Specialization</label>
            <input
              value={editForm.specialization}
              onChange={(e) => setEditForm({ ...editForm, specialization: e.target.value })}
              className="mc-input"
            />
          </div>
          <div>
            <label className="mc-label">Office Location</label>
            <input
              value={editForm.officeLocation}
              onChange={(e) => setEditForm({ ...editForm, officeLocation: e.target.value })}
              className="mc-input"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#263449]">
            <input
              type="checkbox"
              checked={editForm.isAcceptingNew}
              onChange={(e) => setEditForm({ ...editForm, isAcceptingNew: e.target.checked })}
            />
            Accepting new bookings
          </label>
        </div>
      </ConfirmModal>
    </div>
  );
}
