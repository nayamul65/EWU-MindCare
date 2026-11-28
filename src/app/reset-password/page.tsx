"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

function ResetPasswordInner() {
  const searchParams = useSearchParams();
  const [token, setToken] = React.useState(searchParams.get("token") ?? "");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [status, setStatus] = React.useState<{ tone: "success" | "error"; text: string } | null>(
    null
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ tone: "error", text: data.error ?? "Reset failed." });
      } else {
        setStatus({ tone: "success", text: data.message });
      }
    } catch {
      setStatus({ tone: "error", text: "Network error. Please try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-5 p-6 sm:p-8">
        <div className="space-y-1.5">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#E8F0FC] text-[#173D78]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-[#173D78]">Set New Password</h1>
          <p className="text-sm text-[#62738C]">
            Paste your recovery token and choose a strong new password.
          </p>
        </div>

        {status && <Alert tone={status.tone}>{status.text}</Alert>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="token" className="mc-label">
              Reset Token
            </label>
            <input
              id="token"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="mc-input"
            />
          </div>
          <div>
            <label htmlFor="password" className="mc-label">
              New Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mc-input"
            />
          </div>
          <div>
            <label htmlFor="confirmPassword" className="mc-label">
              Confirm New Password
            </label>
            <input
              id="confirmPassword"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mc-input"
            />
          </div>
          <Button type="submit" className="w-full" isLoading={loading}>
            Update Password
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F4F7FC] px-4 py-12">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo href="/" />
          <Link
            href="/login"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#2457A6] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Login
          </Link>
        </div>
        <React.Suspense fallback={null}>
          <ResetPasswordInner />
        </React.Suspense>
      </div>
    </div>
  );
}
