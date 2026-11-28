import Link from "next/link";
import {
  CalendarPlus,
  ArrowRight,
  ShieldCheck,
  Lock,
  HeartHandshake,
  BookOpenCheck,
  Users,
  Shield,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getSchedulingRules } from "@/lib/activity";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

const services = [
  {
    icon: HeartHandshake,
    title: "Individual Counseling",
    description:
      "One-on-one confidential sessions with qualified university counselors for emotional well-being, anxiety, low mood, and personal challenges.",
  },
  {
    icon: BookOpenCheck,
    title: "Academic & Exam Stress Support",
    description:
      "Structured guidance for exam pressure, procrastination, time management, burnout recovery, and adapting to university coursework.",
  },
  {
    icon: Shield,
    title: "Anonymous Initial Requests",
    description:
      "Reach out using a protected case code and passcode without linking your student identity record when you prefer extra privacy before meeting.",
  },
  {
    icon: Users,
    title: "Adjustment & Resilience Guidance",
    description:
      "Supportive conversations around family expectations, interpersonal transitions, homesickness, and building healthy coping habits.",
  },
];

const steps = [
  {
    step: "01",
    title: "Create Your Student Account",
    description: "Register securely with your EWU student credentials or sign in to the MindCare portal.",
  },
  {
    step: "02",
    title: "Choose a Counselor or Anonymous Request",
    description: "Browse counselor specializations or submit an identity-protected anonymous support case.",
  },
  {
    step: "03",
    title: "Select an Available Slot",
    description: "Pick an open in-person or online time slot that fits your academic schedule.",
  },
  {
    step: "04",
    title: "Receive Confirmation",
    description: "Your counselor reviews and confirms your booking, sending real-time portal notifications.",
  },
  {
    step: "05",
    title: "Access Counseling Support",
    description: "Attend your session and continue secure follow-up communication inside your portal.",
  },
];

export default async function HomePage() {
  const [user, rules, counselors] = await Promise.all([
    getCurrentUser(),
    getSchedulingRules(),
    prisma.counselorProfile.findMany({
      where: { user: { isActive: true } },
      include: {
        user: { select: { fullName: true } },
        availabilitySlots: {
          where: {
            isActive: true,
            isBooked: false,
            startTime: { gte: new Date() },
          },
          orderBy: { startTime: "asc" },
          take: 3,
        },
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const bookHref = user?.role === "STUDENT" ? "/student/book" : "/login?next=/student/book";

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FC]">
      <PublicNavbar currentUserRole={user?.role ?? null} />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-[#D7E1EF] bg-white">
          <div className="mc-container py-14 sm:py-20">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-[8px] border border-[#D7E1EF] bg-[#E8F0FC] px-3 py-1.5 text-xs font-semibold text-[#173D78]">
                  <ShieldCheck className="h-4 w-4 text-[#2457A6]" />
                  <span>East West University Psychological Support Service</span>
                </div>

                <h1 className="font-heading text-3xl font-bold tracking-tight text-[#173D78] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.15]">
                  Confidential, compassionate mental health support for your university journey.
                </h1>

                <p className="max-w-2xl text-base leading-relaxed text-[#62738C] sm:text-lg">
                  EWU MindCare connects students with dedicated university counselors for private
                  in-person and online sessions, structured appointment scheduling, and optional
                  anonymous initial support.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href={bookHref}
                    className="inline-flex items-center gap-2 rounded-[10px] bg-[#173D78] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2457A6]"
                  >
                    <CalendarPlus className="h-4 w-4" />
                    Book an Appointment
                  </Link>
                  <Link
                    href="/services"
                    className="inline-flex items-center gap-2 rounded-[10px] bg-[#E8F0FC] px-5 py-3 text-sm font-semibold text-[#173D78] transition-colors hover:bg-[#D8E5F8]"
                  >
                    Explore Services
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-2 text-xs font-medium text-[#62738C]">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="h-4 w-4 text-[#2457A6]" />
                    Role-isolated private records
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#2457A6]" />
                    {counselors.length} Active Campus Counselors
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-[#2457A6]" />
                    {rules.defaultDurationMinutes}-minute guided sessions
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5">
                <Card className="overflow-hidden border-[#D7E1EF] bg-[#F4F7FC]">
                  <div className="border-b border-[#D7E1EF] bg-[#173D78] px-6 py-4 text-white">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#E8F0FC]">
                      Student Support Pathways
                    </p>
                    <h2 className="mt-1 font-heading text-lg font-semibold text-white">
                      Choose how you want to connect
                    </h2>
                  </div>
                  <CardContent className="space-y-3.5 p-5">
                    <div className="rounded-[10px] border border-[#D7E1EF] bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-[#263449]">
                            Standard Counseling Session
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-[#62738C]">
                            Select a counselor, pick an open slot, and message privately inside your
                            student portal.
                          </p>
                        </div>
                        <Badge tone="navy">Scheduled</Badge>
                      </div>
                    </div>

                    <div className="rounded-[10px] border border-[#D7E1EF] bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-[#263449]">
                            Anonymous Support Request
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-[#62738C]">
                            Submit a concern with zero student ID linkage in the database using a
                            private case code and passcode.
                          </p>
                        </div>
                        <Badge tone="success">Protected</Badge>
                      </div>
                    </div>

                    <div className="rounded-[10px] border border-[#D7E1EF] bg-white p-4">
                      <div className="flex items-start gap-2.5 text-xs text-[#62738C]">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#173D78]" />
                        <span>{rules.emergencyNotice}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* About MindCare */}
        <section className="py-16">
          <div className="mc-container">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2457A6]">
                  About EWU MindCare
                </p>
                <h2 className="mt-2 font-heading text-2xl font-bold text-[#173D78] sm:text-3xl">
                  A structured, stigma-free space designed for student well-being.
                </h2>
              </div>
              <div className="space-y-4 text-sm leading-relaxed text-[#62738C] sm:text-base lg:col-span-7">
                <p>
                  University life brings rewarding growth alongside real pressures—academic
                  deadlines, career uncertainty, personal transitions, and emotional fatigue. EWU
                  MindCare provides a dedicated, organized digital gateway to campus psychological
                  support without administrative friction.
                </p>
                <p>
                  Every counseling request, appointment slot, and message thread is governed by
                  strict role-based authorization so students, counselors, and administrators only
                  see what belongs to their role.
                </p>
                <div className="pt-1">
                  <Link
                    href="/about"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2457A6] hover:underline"
                  >
                    Read more about our mission and care standards
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Services Section */}
        <section className="border-y border-[#D7E1EF] bg-white py-16">
          <div className="mc-container">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2457A6]">
                  Support Services
                </p>
                <h2 className="mt-2 font-heading text-2xl font-bold text-[#173D78] sm:text-3xl">
                  How MindCare supports students
                </h2>
              </div>
              <Link
                href="/services"
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#2457A6] bg-white px-4 py-2 text-sm font-medium text-[#173D78] hover:bg-[#E8F0FC]"
              >
                View All Services
              </Link>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {services.map((service) => {
                const Icon = service.icon;
                return (
                  <Card key={service.title} className="flex flex-col">
                    <CardContent className="flex flex-1 flex-col p-5">
                      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#E8F0FC] text-[#173D78]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="font-heading text-base font-semibold text-[#263449]">
                        {service.title}
                      </h3>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-[#62738C]">
                        {service.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Meet Our Counselors (Live DB records) */}
        <section className="py-16">
          <div className="mc-container">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2457A6]">
                  Counseling Team
                </p>
                <h2 className="mt-2 font-heading text-2xl font-bold text-[#173D78] sm:text-3xl">
                  Meet our counselors
                </h2>
                <p className="mt-1.5 text-sm text-[#62738C]">
                  Active counselor profiles and upcoming open availability loaded directly from the
                  MindCare directory.
                </p>
              </div>
              <Link
                href="/counselors"
                className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#E8F0FC] px-4 py-2 text-sm font-medium text-[#173D78] hover:bg-[#D8E5F8]"
              >
                Browse Full Directory
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {counselors.map((c) => {
                const nextSlot = c.availabilitySlots[0];
                return (
                  <Card key={c.id} className="flex flex-col">
                    <CardContent className="flex flex-1 flex-col p-6">
                      <div className="flex items-start gap-4">
                        <img
                          src={c.avatarUrl || "/avatars/counselor-farhana.svg"}
                          alt={c.user.fullName}
                          className="h-16 w-16 rounded-[12px] border border-[#D7E1EF] object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="font-heading text-base font-bold text-[#263449]">
                            {c.user.fullName}
                          </h3>
                          <p className="text-xs font-medium text-[#2457A6]">{c.title}</p>
                          <div className="mt-2">
                            <Badge tone={c.isAcceptingNew ? "success" : "neutral"}>
                              {c.isAcceptingNew ? "Accepting Bookings" : "Waitlist Only"}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 space-y-2 border-t border-[#D7E1EF] pt-4 text-sm">
                        <p className="font-medium text-[#263449]">{c.specialization}</p>
                        <p className="line-clamp-3 text-xs leading-relaxed text-[#62738C]">
                          {c.bio}
                        </p>
                      </div>

                      <div className="mt-4 space-y-1.5 rounded-[10px] bg-[#F4F7FC] p-3 text-xs text-[#62738C]">
                        <p>
                          <span className="font-semibold text-[#263449]">Languages:</span>{" "}
                          {c.languages}
                        </p>
                        <p>
                          <span className="font-semibold text-[#263449]">Next Open Slot:</span>{" "}
                          {nextSlot
                            ? formatDateTime(nextSlot.startTime)
                            : "Check portal for upcoming dates"}
                        </p>
                      </div>

                      <div className="mt-5 pt-1">
                        <Link
                          href={bookHref}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-[#173D78] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2457A6]"
                        >
                          Schedule Session
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="border-y border-[#D7E1EF] bg-white py-16">
          <div className="mc-container">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2457A6]">
                Student Journey
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold text-[#173D78] sm:text-3xl">
                How EWU MindCare works
              </h2>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-5">
              {steps.map((item) => (
                <div
                  key={item.step}
                  className="rounded-[12px] border border-[#D7E1EF] bg-[#F4F7FC] p-5"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#173D78] text-xs font-bold text-white">
                    {item.step}
                  </span>
                  <h3 className="mt-3 font-heading text-sm font-bold text-[#263449]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#62738C]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Privacy & Trust */}
        <section className="py-16">
          <div className="mc-container">
            <Card className="overflow-hidden">
              <div className="grid lg:grid-cols-12">
                <div className="bg-[#173D78] p-8 text-white lg:col-span-5">
                  <div className="inline-flex items-center gap-2 rounded-[8px] bg-white/10 px-3 py-1 text-xs font-semibold text-[#E8F0FC]">
                    <Lock className="h-3.5 w-3.5" />
                    Privacy &amp; Confidentiality
                  </div>
                  <h2 className="mt-4 font-heading text-2xl font-bold text-white">
                    Built with clear, honest privacy boundaries.
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#E8F0FC]/90">
                    Your psychological conversations belong strictly between you and your assigned
                    counselor. Administrators manage system operations and aggregate metrics without
                    reading private counseling threads.
                  </p>
                  <div className="mt-6">
                    <Link
                      href="/privacy"
                      className="inline-flex items-center gap-1.5 rounded-[10px] bg-white px-4 py-2 text-sm font-semibold text-[#173D78] hover:bg-[#E8F0FC]"
                    >
                      Review Privacy Model
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
                <div className="grid gap-5 p-8 sm:grid-cols-2 lg:col-span-7">
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-[#263449]">
                      Strict Role Segregation
                    </h3>
                    <p className="text-xs leading-relaxed text-[#62738C]">
                      Every route enforces server-side authentication and role checks so students,
                      counselors, and administrators cannot cross privilege boundaries.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-[#263449]">
                      Unlinked Anonymous Requests
                    </h3>
                    <p className="text-xs leading-relaxed text-[#62738C]">
                      Anonymous cases store no student user ID in the database and are unlocked only
                      via a one-time generated case code and secret passcode.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-[#263449]">
                      Clear Technical Limitations
                    </h3>
                    <p className="text-xs leading-relaxed text-[#62738C]">
                      We never claim impossible absolute anonymity: network metadata, voluntary
                      self-identification in text, or lost passcodes remain inherent boundaries.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-[#263449]">
                      Non-Emergency Scope
                    </h3>
                    <p className="text-xs leading-relaxed text-[#62738C]">
                      MindCare supports scheduled counseling and guidance, not medical diagnosis or
                      immediate emergency crisis dispatch.
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </section>
      </main>

      <PublicFooter config={rules} />
    </div>
  );
}
