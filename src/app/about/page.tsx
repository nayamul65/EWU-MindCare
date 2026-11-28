import Link from "next/link";
import { ShieldCheck, HeartHandshake, Lock, Users } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getSchedulingRules } from "@/lib/activity";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const [user, rules] = await Promise.all([getCurrentUser(), getSchedulingRules()]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FC]">
      <PublicNavbar currentUserRole={user?.role ?? null} />
      <main className="flex-1 py-12 sm:py-16">
        <div className="mc-container space-y-10">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2457A6]">
              About EWU MindCare
            </p>
            <h1 className="font-heading text-3xl font-bold text-[#173D78] sm:text-4xl">
              Supporting student resilience, academic balance, and emotional health.
            </h1>
            <p className="text-base leading-relaxed text-[#62738C]">
              EWU MindCare is a dedicated university psychological support platform designed to make
              accessing campus counseling straightforward, calm, and confidential.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardContent className="space-y-3 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#E8F0FC] text-[#173D78]">
                  <HeartHandshake className="h-5 w-5" />
                </div>
                <h2 className="font-heading text-lg font-semibold text-[#263449]">
                  Human-Centered Care
                </h2>
                <p className="text-sm leading-relaxed text-[#62738C]">
                  Students can choose counselors whose specializations fit their needs and select
                  either in-person campus sessions or online appointments.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="space-y-3 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#E8F0FC] text-[#173D78]">
                  <Lock className="h-5 w-5" />
                </div>
                <h2 className="font-heading text-lg font-semibold text-[#263449]">
                  Confidential Architecture
                </h2>
                <p className="text-sm leading-relaxed text-[#62738C]">
                  Counseling conversations and anonymous requests are separated from administrative
                  reporting so student privacy is structurally protected.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="space-y-3 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#E8F0FC] text-[#173D78]">
                  <Users className="h-5 w-5" />
                </div>
                <h2 className="font-heading text-lg font-semibold text-[#263449]">
                  Coordinated Campus Team
                </h2>
                <p className="text-sm leading-relaxed text-[#62738C]">
                  Counselors manage live availability slots and requests without double-booking,
                  while administrators maintain configurable scheduling rules.
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-6 w-6 text-[#173D78]" />
                <div>
                  <h3 className="font-heading text-base font-semibold text-[#263449]">
                    Ready to connect with a counselor?
                  </h3>
                  <p className="text-sm text-[#62738C]">
                    Browse available counselors or register with your EWU student ID.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link
                  href="/counselors"
                  className="rounded-[10px] bg-[#E8F0FC] px-4 py-2 text-sm font-medium text-[#173D78] hover:bg-[#D8E5F8]"
                >
                  Meet Counselors
                </Link>
                <Link
                  href="/register"
                  className="rounded-[10px] bg-[#173D78] px-4 py-2 text-sm font-medium text-white hover:bg-[#2457A6]"
                >
                  Student Registration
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
