"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

export function RegisterForm() {
  const router = useRouter();
  const [form, setForm] = React.useState({
    fullName: "",
    email: "",
    studentIdNumber: "",
    department: "",
    semester: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  function updateField(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Registration failed.");
        return;
      }
      router.push(data.redirectTo || "/student");
      router.refresh();
    } catch {
      setError("Network error during registration. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-5 p-6 sm:p-8">
        <div className="space-y-1.5">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#E8F0FC] text-[#173D78]">
            <UserPlus className="h-5 w-5" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-[#173D78]">
            Student Registration
          </h1>
          <p className="text-sm text-[#62738C]">
            Create your confidential EWU MindCare student account. Counselor and administrator
            accounts are provisioned separately by campus administration.
          </p>
        </div>

        {error && <Alert tone="error">{error}</Alert>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="fullName" className="mc-label">
                Full Name
              </label>
              <input
                id="fullName"
                required
                value={form.fullName}
                onChange={(e) => updateField("fullName", e.target.value)}
                placeholder="Your full name"
                className="mc-input"
              />
            </div>

            <div>
              <label htmlFor="email" className="mc-label">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="student@std.ewu.edu.bd"
                className="mc-input"
              />
            </div>

            <div>
              <label htmlFor="studentIdNumber" className="mc-label">
                EWU Student ID
              </label>
              <input
                id="studentIdNumber"
                required
                value={form.studentIdNumber}
                onChange={(e) => updateField("studentIdNumber", e.target.value)}
                placeholder="2023-1-60-001"
                className="mc-input"
              />
            </div>

            <div>
              <label htmlFor="department" className="mc-label">
                Department
              </label>
              <input
                id="department"
                required
                value={form.department}
                onChange={(e) => updateField("department", e.target.value)}
                placeholder="Computer Science & Engineering"
                className="mc-input"
              />
            </div>

            <div>
              <label htmlFor="semester" className="mc-label">
                Semester / Level
              </label>
              <input
                id="semester"
                required
                value={form.semester}
                onChange={(e) => updateField("semester", e.target.value)}
                placeholder="Fall 2026"
                className="mc-input"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="phone" className="mc-label">
                Phone Number (Optional)
              </label>
              <input
                id="phone"
                value={form.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                placeholder="Optional contact number"
                className="mc-input"
              />
            </div>

            <div>
              <label htmlFor="password" className="mc-label">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={form.password}
                onChange={(e) => updateField("password", e.target.value)}
                placeholder="Min 8 chars, upper, lower, number"
                className="mc-input"
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="mc-label">
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                required
                value={form.confirmPassword}
                onChange={(e) => updateField("confirmPassword", e.target.value)}
                placeholder="Re-enter password"
                className="mc-input"
              />
            </div>
          </div>

          <Button type="submit" className="w-full" isLoading={loading}>
            Create Student Account
          </Button>
        </form>

        <div className="border-t border-[#D7E1EF] pt-4 text-center text-sm text-[#62738C]">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-[#2457A6] hover:underline">
            Sign in
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
