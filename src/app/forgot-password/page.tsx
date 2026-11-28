"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [status, setStatus] = React.useState<{ tone: "success" | "error"; text: string } | null>(
    null
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ tone: "error", text: data.error ?? "Unable to submit request." });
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
    <div className="flex min-h-screen flex-col justify-center bg-[#F4F7FC] px-4 py-12">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo href="/" />
          <Link
            href="/login"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#2457A6] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Login
          </Link>
        </div>

        <Card>
          <CardContent className="space-y-5 p-6 sm:p-8">
            <div className="space-y-1.5">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#E8F0FC] text-[#173D78]">
                <KeyRound className="h-5 w-5" />
              </div>
              <h1 className="font-heading text-2xl font-bold text-[#173D78]">Password Recovery</h1>
              <p className="text-sm text-[#62738C]">
                Enter your registered email address to receive a time-limited reset token.
              </p>
            </div>

            {status && <Alert tone={status.tone}>{status.text}</Alert>}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="mc-label">
                  Account Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@std.ewu.edu.bd"
                  className="mc-input"
                />
              </div>
              <Button type="submit" className="w-full" isLoading={loading}>
                Request Reset Link
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
