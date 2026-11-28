"use client";

import * as React from "react";
import { Save, KeyRound } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

interface CounselorProfileProps {
  initialData: {
    fullName: string;
    email: string;
    title: string;
    specialization: string;
    bio: string;
    qualifications: string;
    languages: string;
    yearsExperience: number;
    officeLocation: string;
    avatarUrl: string;
    isAcceptingNew: boolean;
  };
}

const avatarOptions = [
  { label: "Navy Portrait (FR)", value: "/avatars/counselor-farhana.svg" },
  { label: "Blue Portrait (TI)", value: "/avatars/counselor-tariqul.svg" },
  { label: "Soft Portrait (NC)", value: "/avatars/counselor-nusrat.svg" },
];

export function CounselorProfileClient({ initialData }: CounselorProfileProps) {
  const [form, setForm] = React.useState(initialData);
  const [saving, setSaving] = React.useState(false);
  const [msg, setMsg] = React.useState<{ tone: "success" | "error"; text: string } | null>(null);

  const [pwForm, setPwForm] = React.useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [savingPw, setSavingPw] = React.useState(false);
  const [pwMsg, setPwMsg] = React.useState<{ tone: "success" | "error"; text: string } | null>(
    null
  );

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/counselor/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ tone: "error", text: data.error ?? "Save failed." });
      } else {
        setMsg({ tone: "success", text: "Professional profile updated." });
      }
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setSavingPw(true);
    setPwMsg(null);
    try {
      const res = await fetch("/api/account/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pwForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwMsg({ tone: "error", text: data.error ?? "Password update failed." });
      } else {
        setPwMsg({ tone: "success", text: "Password updated." });
        setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      }
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#173D78]">Counselor Profile</h1>
        <p className="text-sm text-[#62738C]">
          Manage your public counseling profile, biography, and availability status.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Professional Information
              </h2>
            </CardHeader>
            <CardContent className="space-y-4">
              {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
              <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mc-label">Full Name</label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Professional Title</label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mc-label">Specialization</label>
                  <input
                    required
                    value={form.specialization}
                    onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mc-label">Biography</label>
                  <textarea
                    rows={4}
                    required
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Qualifications</label>
                  <input
                    value={form.qualifications}
                    onChange={(e) => setForm({ ...form, qualifications: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Languages</label>
                  <input
                    required
                    value={form.languages}
                    onChange={(e) => setForm({ ...form, languages: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Years of Experience</label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={form.yearsExperience}
                    onChange={(e) => setForm({ ...form, yearsExperience: Number(e.target.value) })}
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Office Location</label>
                  <input
                    value={form.officeLocation}
                    onChange={(e) => setForm({ ...form, officeLocation: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mc-label">Profile Image</label>
                  <select
                    value={form.avatarUrl}
                    onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
                    className="mc-input"
                  >
                    {avatarOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="flex items-center gap-2 text-sm text-[#263449]">
                    <input
                      type="checkbox"
                      checked={form.isAcceptingNew}
                      onChange={(e) => setForm({ ...form, isAcceptingNew: e.target.checked })}
                    />
                    Currently accepting new student bookings
                  </label>
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" isLoading={saving}>
                    <Save className="h-4 w-4" />
                    Save Profile
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Account Security
              </h2>
            </CardHeader>
            <CardContent className="space-y-4">
              {pwMsg && <Alert tone={pwMsg.tone}>{pwMsg.text}</Alert>}
              <form onSubmit={changePassword} className="space-y-4">
                <div>
                  <label className="mc-label">Current Password</label>
                  <input
                    type="password"
                    required
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">New Password</label>
                  <input
                    type="password"
                    required
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    value={pwForm.confirmPassword}
                    onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <Button type="submit" variant="secondary" className="w-full" isLoading={savingPw}>
                  <KeyRound className="h-4 w-4" />
                  Update Password
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
