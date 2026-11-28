"use client";

import * as React from "react";
import { Save, KeyRound } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

interface StudentProfileFormProps {
  initialData: {
    fullName: string;
    email: string;
    studentIdNumber: string;
    department: string;
    semester: string;
    phone: string;
    emergencyContactName: string;
    emergencyContactRelation: string;
    preferredLanguage: string;
    emailNotifications: boolean;
  };
}

export function StudentProfileClient({ initialData }: StudentProfileFormProps) {
  const [form, setForm] = React.useState(initialData);
  const [saving, setSaving] = React.useState(false);
  const [profileMsg, setProfileMsg] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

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
    setProfileMsg(null);
    try {
      const res = await fetch("/api/student/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileMsg({ tone: "error", text: data.error ?? "Update failed." });
      } else {
        setProfileMsg({ tone: "success", text: "Profile preferences saved." });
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
        setPwMsg({ tone: "error", text: data.error ?? "Password change failed." });
      } else {
        setPwMsg({ tone: "success", text: "Password updated securely." });
        setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      }
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#173D78]">Profile &amp; Settings</h1>
        <p className="text-sm text-[#62738C]">
          Update your personal details, notification settings, and account password.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Personal &amp; Academic Details
              </h2>
            </CardHeader>
            <CardContent className="space-y-4">
              {profileMsg && <Alert tone={profileMsg.tone}>{profileMsg.text}</Alert>}
              <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mc-label">Full Name</label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">University Email</label>
                  <input disabled value={form.email} className="mc-input" />
                </div>
                <div>
                  <label className="mc-label">Student ID Number</label>
                  <input disabled value={form.studentIdNumber} className="mc-input" />
                </div>
                <div>
                  <label className="mc-label">Department</label>
                  <input
                    required
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Semester</label>
                  <input
                    required
                    value={form.semester}
                    onChange={(e) => setForm({ ...form, semester: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Phone (Optional)</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Preferred Language</label>
                  <select
                    value={form.preferredLanguage}
                    onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
                    className="mc-input"
                  >
                    <option value="English">English</option>
                    <option value="Bangla">Bangla</option>
                    <option value="English & Bangla">English &amp; Bangla</option>
                  </select>
                </div>
                <div>
                  <label className="mc-label">Emergency Contact Name (Optional)</label>
                  <input
                    value={form.emergencyContactName}
                    onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })}
                    className="mc-input"
                  />
                </div>
                <div>
                  <label className="mc-label">Relationship (Optional)</label>
                  <input
                    value={form.emergencyContactRelation}
                    onChange={(e) =>
                      setForm({ ...form, emergencyContactRelation: e.target.value })
                    }
                    className="mc-input"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="flex items-center gap-2 text-sm text-[#263449]">
                    <input
                      type="checkbox"
                      checked={form.emailNotifications}
                      onChange={(e) => setForm({ ...form, emailNotifications: e.target.checked })}
                    />
                    Receive appointment status and message notifications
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
                Change Password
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
