import Link from "next/link";
import { MapPin, Mail, Clock, ShieldAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getSchedulingRules } from "@/lib/activity";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const [user, rules] = await Promise.all([getCurrentUser(), getSchedulingRules()]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FC]">
      <PublicNavbar currentUserRole={user?.role ?? null} />
      <main className="flex-1 py-12 sm:py-16">
        <div className="mc-container space-y-8">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2457A6]">
              Contact &amp; Support Resources
            </p>
            <h1 className="font-heading text-3xl font-bold text-[#173D78] sm:text-4xl">
              Reaching the EWU MindCare team
            </h1>
            <p className="text-base text-[#62738C]">
              All campus contact details and emergency guidance below are managed through verified
              administrator settings.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardContent className="space-y-2 p-6">
                <MapPin className="h-5 w-5 text-[#2457A6]" />
                <h2 className="font-heading text-base font-semibold text-[#263449]">
                  Counseling Office
                </h2>
                <p className="text-sm text-[#62738C]">{rules.supportOfficeName}</p>
                <p className="text-xs text-[#62738C]">{rules.supportOfficeLocation}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="space-y-2 p-6">
                <Mail className="h-5 w-5 text-[#2457A6]" />
                <h2 className="font-heading text-base font-semibold text-[#263449]">
                  Support Email
                </h2>
                <p className="text-sm text-[#62738C]">{rules.supportContactEmail}</p>
                <p className="text-xs text-[#62738C]">
                  For confidential inquiries, please log in and use the portal messaging system.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="space-y-2 p-6">
                <Clock className="h-5 w-5 text-[#2457A6]" />
                <h2 className="font-heading text-base font-semibold text-[#263449]">
                  Service Hours
                </h2>
                <p className="text-sm text-[#62738C]">{rules.supportHours}</p>
              </CardContent>
            </Card>
          </div>

          <Card className="border-[#D7E1EF] bg-white">
            <CardContent className="space-y-4 p-6">
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-[#173D78]" />
                <div className="space-y-2">
                  <h2 className="font-heading text-lg font-semibold text-[#173D78]">
                    Emergency &amp; Scope Information
                  </h2>
                  <p className="text-sm font-medium text-[#263449]">{rules.emergencyContactLabel}</p>
                  <p className="text-sm leading-relaxed text-[#62738C]">{rules.emergencyNotice}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/student/book"
                  className="rounded-[10px] bg-[#173D78] px-4 py-2 text-sm font-medium text-white hover:bg-[#2457A6]"
                >
                  Schedule Counseling Session
                </Link>
                <Link
                  href="/student/anonymous"
                  className="rounded-[10px] bg-[#E8F0FC] px-4 py-2 text-sm font-medium text-[#173D78] hover:bg-[#D8E5F8]"
                >
                  Submit Anonymous Request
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
