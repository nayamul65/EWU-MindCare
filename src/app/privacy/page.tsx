import Link from "next/link";
import { Lock, ShieldCheck, AlertTriangle } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getSchedulingRules } from "@/lib/activity";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  const [user, rules] = await Promise.all([getCurrentUser(), getSchedulingRules()]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FC]">
      <PublicNavbar currentUserRole={user?.role ?? null} />
      <main className="flex-1 py-12 sm:py-16">
        <div className="mc-container max-w-4xl space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2457A6]">
              Confidentiality &amp; Privacy Model
            </p>
            <h1 className="font-heading text-3xl font-bold text-[#173D78]">
              How student data and anonymous requests are protected
            </h1>
          </div>

          <Card>
            <CardContent className="space-y-4 p-6 text-sm leading-relaxed text-[#62738C]">
              <div className="flex items-center gap-2 text-[#173D78]">
                <ShieldCheck className="h-5 w-5" />
                <h2 className="font-heading text-lg font-semibold text-[#173D78]">
                  1. Standard Counseling Appointments
                </h2>
              </div>
              <p>
                When you book a regular counseling appointment, your student profile is accessible
                only to you and the assigned counselor. Administrators can view operational metrics
                (dates, statuses, and aggregate counts) for scheduling oversight and reporting, but
                cannot read private counseling message threads.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4 p-6 text-sm leading-relaxed text-[#62738C]">
              <div className="flex items-center gap-2 text-[#173D78]">
                <Lock className="h-5 w-5" />
                <h2 className="font-heading text-lg font-semibold text-[#173D78]">
                  2. Genuine Anonymous Counseling Requests
                </h2>
              </div>
              <p>
                Anonymous requests are stored with <code className="rounded bg-[#E8F0FC] px-1.5 py-0.5 text-xs text-[#173D78]">studentId = NULL</code>{" "}
                and <code className="rounded bg-[#E8F0FC] px-1.5 py-0.5 text-xs text-[#173D78]">senderId = NULL</code>{" "}
                in the database. Neither counselors nor administrators can query your name, email,
                or EWU Student ID from an anonymous case record.
              </p>
              <p>
                Access to view counselor replies or send follow-up messages relies on a one-time
                generated Case Code and Passcode (stored only as a cryptographic hash on the server).
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4 p-6 text-sm leading-relaxed text-[#62738C]">
              <div className="flex items-center gap-2 text-[#173D78]">
                <AlertTriangle className="h-5 w-5" />
                <h2 className="font-heading text-lg font-semibold text-[#173D78]">
                  3. Honest Limitations
                </h2>
              </div>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  If you lose your anonymous Case Code or Passcode, EWU MindCare cannot recover or
                  match the case to your account because no identity link exists.
                </li>
                <li>
                  Avoid typing your name, student ID, phone number, or identifying details inside the
                  anonymous message body.
                </li>
                <li>
                  Standard server network metadata (such as campus IP logs or timestamps) may still
                  exist at the infrastructure layer outside the application database.
                </li>
                <li>{rules.emergencyNotice}</li>
              </ul>
              <div className="pt-2">
                <Link
                  href="/student/anonymous"
                  className="inline-flex rounded-[10px] bg-[#173D78] px-4 py-2 text-sm font-medium text-white hover:bg-[#2457A6]"
                >
                  Open Anonymous Request Portal
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <PublicFooter config={rules} />
    </div>
  );
}
