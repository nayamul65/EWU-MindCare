"use client";

import * as React from "react";
import { ShieldCheck, UserPlus, UserX, UserCheck } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateOnly } from "@/lib/utils";

interface AdminRow {
  id: string;
  fullName: string;
  email: string;
  isActive: boolean;
  createdAt: string;
}

export function AdminAdminsClient({ currentUserId }: { currentUserId: string }) {
  const [admins, setAdmins] = React.useState<AdminRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [feedback, setFeedback] = React.useState<{ tone: "success" | "error"; text: string } | null>(
    null
  );
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [creating, setCreating] = React.useState(false);

  const loadAdmins = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/admins");
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "error", text: data.error ?? "Failed to load administrators." });
      } else {
        setAdmins(data.admins ?? []);
      }
    } catch {
      setFeedback({ tone: "error", text: "Network error while loading administrators." });
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "error", text: data.error ?? "Could not create administrator." });
      } else {
        setFeedback({
          tone: "success",
          text: `Administrator account created for ${data.admin.email}. Recommend changing the temporary password after first login.`,
        });
        setFullName("");
        setEmail("");
        setPassword("");
        await loadAdmins();
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleActive(admin: AdminRow) {
    setFeedback(null);
    const res = await fetch("/api/admin/admins", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: admin.id, action: "toggle_active" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ tone: "error", text: data.error ?? "Status update failed." });
    } else {
      setFeedback({
        tone: "success",
        text: `${admin.fullName} is now ${data.isActive ? "active" : "deactivated"}.`,
      });
      await loadAdmins();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#173D78]">
          Administrator Accounts
        </h1>
        <p className="text-sm text-[#62738C]">
          Provision new platform administrators and manage account activation status.
        </p>
      </div>

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <UserPlus className="h-4 w-4 text-[#2457A6]" />
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Provision Administrator
              </h2>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label htmlFor="admin-name" className="mc-label">
                    Full Name
                  </label>
                  <input
                    id="admin-name"
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Campus Operations Lead"
                    className="mc-input"
                  />
                </div>
                <div>
                  <label htmlFor="admin-email" className="mc-label">
                    Official Email
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ops.admin@mindcare.ewu.edu.bd"
                    className="mc-input"
                  />
                </div>
                <div>
                  <label htmlFor="admin-password" className="mc-label">
                    Temporary Password
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 chars, upper, lower & number"
                    className="mc-input"
                  />
                  <p className="mt-1 text-xs text-[#62738C]">
                    Share securely; recommend updating via Forgot Password or account settings on first sign-in.
                  </p>
                </div>
                <Button type="submit" className="w-full" isLoading={creating}>
                  <UserPlus className="h-4 w-4" />
                  Create Administrator
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-7">
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-[#263449]">
                Existing Administrators ({admins.length})
              </h2>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-sm text-[#62738C]">Loading administrators...</p>
              ) : admins.length === 0 ? (
                <EmptyState
                  icon={ShieldCheck}
                  title="No administrators found"
                  description="Provision an administrator account using the form."
                />
              ) : (
                <div className="space-y-3">
                  {admins.map((admin) => (
                    <div
                      key={admin.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#D7E1EF] bg-[#F4F7FC] p-3.5"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-[#263449]">{admin.fullName}</p>
                          {admin.id === currentUserId && <Badge tone="navy">You</Badge>}
                          <Badge tone={admin.isActive ? "success" : "danger"}>
                            {admin.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                        <p className="text-xs text-[#62738C]">
                          {admin.email} · Created {formatDateOnly(admin.createdAt)}
                        </p>
                      </div>
                      <Button
                        variant={admin.isActive ? "danger" : "outline"}
                        size="sm"
                        onClick={() => handleToggleActive(admin)}
                      >
                        {admin.isActive ? (
                          <>
                            <UserX className="h-3.5 w-3.5" />
                            Deactivate
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5" />
                            Reactivate
                          </>
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
