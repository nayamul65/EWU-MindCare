"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LockKeyhole, LogIn } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

export function LoginForm({ nextUrl }: { nextUrl?: string }) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Sign in failed.");
        return;
      }

      const target =
        nextUrl && nextUrl.startsWith("/") && !nextUrl.startsWith("//")
          ? nextUrl
          : data.redirectTo || "/";
      router.push(target);
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-5 p-6 sm:p-8">
        <div className="space-y-1.5">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#E8F0FC] text-[#173D78]">
            <LockKeyhole className="h-5 w-5" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-[#173D78]">Sign in to MindCare</h1>
          <p className="text-sm text-[#62738C]">
            Access your Student, Counselor, or Administrator portal.
          </p>
        </div>

        {error && <Alert tone="error">{error}</Alert>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mc-label">
              University Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@std.ewu.edu.bd"
              className="mc-input"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="password" className="text-sm font-medium text-[#263449]">
                Password
              </label>
              <Link href="/forgot-password" className="text-xs font-medium text-[#2457A6] hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="mc-input"
            />
          </div>

          <Button type="submit" className="w-full" isLoading={loading}>
            <LogIn className="h-4 w-4" />
            Sign In
          </Button>
        </form>

        <div className="border-t border-[#D7E1EF] pt-4 text-center text-sm text-[#62738C]">
          New EWU student?{" "}
          <Link href="/register" className="font-semibold text-[#2457A6] hover:underline">
            Create student account
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
