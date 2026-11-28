"use client";

import * as React from "react";
import { Search, UserX, UserCheck, Pencil } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { ConfirmModal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";

interface StudentRow {
  id: string;
  fullName: string;
  email: string;
  isActive: boolean;
  createdAt: string;
  studentProfile: {
    id: string;
    studentIdNumber: string;
    department: string | null;
    semester: string | null;
    _count: { appointments: number };
  } | null;
}

export function AdminStudentsClient() {
  const [students, setStudents] = React.useState<StudentRow[]>([]);
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [loading, setLoading] = React.useState(true);
  const [feedback, setFeedback] = React.useState<{ tone: "success" | "error"; text: string } | null>(
    null
  );

  const [toggleTarget, setToggleTarget] = React.useState<StudentRow | null>(null);
  const [editTarget, setEditTarget] = React.useState<StudentRow | null>(null);
  const [editForm, setEditForm] = React.useState({ fullName: "", department: "", semester: "" });

  const loadStudents = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      params.set("status", statusFilter);
      const res = await fetch(`/api/admin/students?${params.toString()}`);
      const data = await res.json();
      setStudents(data.students ?? []);
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter]);

  React.useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  async function confirmToggle() {
    if (!toggleTarget) return;
    const res = await fetch("/api/admin/students", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: toggleTarget.id, action: "toggle_active" }),
    });
    const data = await res.json();
    if (res.ok) {
      setFeedback({
        tone: "success",
        text: `Student account ${data.isActive ? "reactivated" : "deactivated"}.`,
      });
      setToggleTarget(null);
      await loadStudents();
    } else {
      setFeedback({ tone: "error", text: data.error ?? "Update failed." });
    }
  }

  async function saveEdit() {
    if (!editTarget) return;
    const res = await fetch("/api/admin/students", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: editTarget.id, action: "edit", ...editForm }),
    });
    const data = await res.json();
    if (res.ok) {
      setFeedback({ tone: "success", text: "Student details updated." });
      setEditTarget(null);
      await loadStudents();
    } else {
      setFeedback({ tone: "error", text: data.error ?? "Update failed." });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#173D78]">Student Management</h1>
        <p className="text-sm text-[#62738C]">
          Search student accounts, update academic info, or deactivate/reactivate portal access.
        </p>
      </div>

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#62738C]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, email, student ID, or department..."
              className="mc-input pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "ALL" | "ACTIVE" | "INACTIVE")}
            className="mc-input sm:w-48"
          >
            <option value="ALL">All Accounts</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Deactivated Only</option>
          </select>
        </CardContent>
      </Card>

      {loading ? (
        <Card>
          <CardContent className="p-6 text-sm text-[#62738C]">Loading students...</CardContent>
        </Card>
      ) : students.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching students"
          description="Adjust your search query or account status filter."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#D7E1EF] bg-[#F4F7FC] text-xs text-[#62738C]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Student</th>
                  <th className="px-5 py-3 font-semibold">Student ID</th>
                  <th className="px-5 py-3 font-semibold">Department &amp; Semester</th>
                  <th className="px-5 py-3 font-semibold">Sessions</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D7E1EF]">
                {students.map((s) => (
                  <tr key={s.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#263449]">{s.fullName}</p>
                      <p className="text-xs text-[#62738C]">{s.email}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#263449]">
                      {s.studentProfile?.studentIdNumber ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#62738C]">
                      <p>{s.studentProfile?.department ?? "—"}</p>
                      <p>{s.studentProfile?.semester ?? ""}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold text-[#173D78]">
                      {s.studentProfile?._count.appointments ?? 0}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={s.isActive ? "success" : "danger"}>
                        {s.isActive ? "Active" : "Deactivated"}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditTarget(s);
                            setEditForm({
                              fullName: s.fullName,
                              department: s.studentProfile?.department ?? "",
                              semester: s.studentProfile?.semester ?? "",
                            });
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          variant={s.isActive ? "danger" : "secondary"}
                          size="sm"
                          onClick={() => setToggleTarget(s)}
                        >
                          {s.isActive ? (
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <ConfirmModal
        open={Boolean(toggleTarget)}
        title={toggleTarget?.isActive ? "Deactivate Student Account" : "Reactivate Student Account"}
        description={
          toggleTarget?.isActive
            ? `Deactivating ${toggleTarget.fullName} will immediately end active sessions and prevent login.`
            : `Reactivating ${toggleTarget?.fullName} will restore portal access.`
        }
        confirmLabel={toggleTarget?.isActive ? "Deactivate" : "Reactivate"}
        variant={toggleTarget?.isActive ? "danger" : "primary"}
        onConfirm={confirmToggle}
        onClose={() => setToggleTarget(null)}
      />

      <ConfirmModal
        open={Boolean(editTarget)}
        title="Edit Permitted Student Info"
        description="Update student name or academic registration fields."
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
            <label className="mc-label">Department</label>
            <input
              value={editForm.department}
              onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
              className="mc-input"
            />
          </div>
          <div>
            <label className="mc-label">Semester</label>
            <input
              value={editForm.semester}
              onChange={(e) => setEditForm({ ...editForm, semester: e.target.value })}
              className="mc-input"
            />
          </div>
        </div>
      </ConfirmModal>
    </div>
  );
}
