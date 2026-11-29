import Link from "next/link";
import {
  HeartHandshake,
  Shield,
  BookOpenCheck,
  CalendarPlus,
  ArrowRight,
  Lock,
  Clock,
  Sparkles,
  PhoneCall,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getSchedulingRules } from "@/lib/activity";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import { HeroSlideshow, type SlideData } from "@/components/home/hero-slideshow";

export const dynamic = "force-dynamic";

const serviceShortcuts = [
  {
    icon: HeartHandshake,
    title: "Individual Counseling",
    description:
      "One-on-one confidential sessions with qualified counselors for anxiety, emotional wellbeing, and personal growth.",
    badge: "Confidential",
    href: "/services",
    cta: "Explore Counseling",
  },
  {
    icon: Shield,
    title: "Anonymous Support",
    description:
      "Reach out using a secret case code and passcode with zero student identity record linkage in the database.",
    badge: "Identity-Protected",
    href: "/student/anonymous",
    cta: "Start Anonymous Case",
  },
  {
    icon: BookOpenCheck,
    title: "Academic & Stress Support",
    description:
      "Structured guidance for exam pressure, procrastination, study burnout, and university life adjustments.",
    badge: "Student Success",
    href: "/services",
    cta: "View Resources",
  },
];

const howItWorksSteps = [
  {
    step: "01",
    title: "Choose Your Pathway",
    description: "Browse certified university counselors or initiate an identity-protected anonymous support inquiry.",
  },
  {
    step: "02",
    title: "Select an Open Slot",
    description: "Pick an available in-person or online consultation time slot that fits your academic class schedule.",
  },
  {
    step: "03",
    title: "Connect Confidentially",
    description: "Meet your counselor in a supportive space and continue private follow-up messaging in your portal.",
  },
];

export default async function HomePage() {
  const now = new Date();

  const [user, rules, counselors, dbSlides] = await Promise.all([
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
            startTime: { gte: now },
          },
          orderBy: { startTime: "asc" },
          take: 1,
        },
      },
      orderBy: { createdAt: "asc" },
      take: 3,
    }),
    prisma.heroSlide.findMany({
      where: {
        isActive: true,
        OR: [
          { publishStart: null, publishEnd: null },
          { publishStart: { lte: now }, publishEnd: null },
          { publishStart: null, publishEnd: { gte: now } },
          { publishStart: { lte: now }, publishEnd: { gte: now } },
        ],
      },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  const bookHref = user?.role === "STUDENT" ? "/student/book" : "/login?next=/student/book";

  const slides: SlideData[] = dbSlides.map((s) => ({
    id: s.id,
    title: s.title,
    description: s.description,
    imageUrl: s.imageUrl,
    altText: s.altText,
    buttonText: s.buttonText,
    buttonUrl: s.buttonUrl,
    secondaryButtonText: s.secondaryButtonText,
    secondaryButtonUrl: s.secondaryButtonUrl,
    displayOrder: s.displayOrder,
  }));

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FC]">
      {/* 1. Navbar */}
      <PublicNavbar currentUserRole={user?.role ?? null} />

      <main className="flex-1">
        {/* 2. Hero Image Slideshow (Admin Managed) */}
        <HeroSlideshow slides={slides} defaultBookHref={bookHref} />

        {/* 3. Three Quick-Access Service Shortcuts */}
        <section className="relative z-20 -mt-10 sm:-mt-12">
          <div className="mc-container">
            <div className="grid gap-5 md:grid-cols-3">
              {serviceShortcuts.map((item) => {
                const Icon = item.icon;
                return (
                  <Card
                    key={item.title}
                    className="flex flex-col border-[#D7E1EF] bg-white shadow-sm transition-all hover:border-[#2457A6] hover:shadow-md"
                  >
                    <CardContent className="flex flex-1 flex-col p-6">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#E8F0FC] text-[#173D78]">
                          <Icon className="h-5 w-5" />
                        </div>
                        <Badge tone="navy">{item.badge}</Badge>
                      </div>

                      <h3 className="mt-4 font-heading text-lg font-bold text-[#263449]">
                        {item.title}
                      </h3>

                      <p className="mt-2 flex-1 text-sm leading-relaxed text-[#62738C]">
                        {item.description}
                      </p>

                      <div className="mt-5 border-t border-[#D7E1EF] pt-4">
                        <Link
                          href={item.href}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2457A6] transition-colors hover:text-[#173D78]"
                        >
                          {item.cta}
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Short About MindCare Section */}
        <section className="py-16 sm:py-20">
          <div className="mc-container">
            <div className="rounded-[16px] border border-[#D7E1EF] bg-white p-8 sm:p-12">
              <div className="grid items-center gap-8 lg:grid-cols-12">
                <div className="space-y-3 lg:col-span-5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2457A6]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>About EWU MindCare</span>
                  </div>
                  <h2 className="font-heading text-2xl font-bold tracking-tight text-[#173D78] sm:text-3xl">
                    Dedicated psychological care for East West University students.
                  </h2>
                </div>

                <div className="space-y-4 text-sm leading-relaxed text-[#62738C] sm:text-base lg:col-span-7">
                  <p>
                    MindCare offers a structured, professional gateway to campus mental health
                    support. Every student appointment, private consultation note, and message
                    thread is safeguarded by strict university confidentiality standards and
                    role-isolated access.
                  </p>
                  <div className="flex flex-wrap items-center gap-6 pt-1 text-xs font-medium text-[#62738C]">
                    <span className="inline-flex items-center gap-1.5">
                      <Lock className="h-4 w-4 text-[#2457A6]" />
                      Strict Role Boundaries
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-[#2457A6]" />
                      {rules.defaultDurationMinutes}-Minute Guided Sessions
                    </span>
                  </div>
                  <div className="pt-2">
                    <Link
                      href="/about"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2457A6] hover:underline"
                    >
                      Learn more about our counselors and standards
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Counselor Preview (Live DB records) */}
        <section className="border-t border-[#D7E1EF] bg-white py-16 sm:py-20">
          <div className="mc-container">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2457A6]">
                  Campus Counselors
                </p>
                <h2 className="mt-1 font-heading text-2xl font-bold text-[#173D78] sm:text-3xl">
                  Meet our psychological support team
                </h2>
                <p className="mt-1 text-sm text-[#62738C]">
                  Certified counselors available for confidential in-person and online sessions.
                </p>
              </div>
              <Link
                href="/counselors"
                className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#E8F0FC] px-4 py-2 text-sm font-semibold text-[#173D78] transition-colors hover:bg-[#D8E5F8]"
              >
                Browse Full Directory
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {counselors.map((c) => {
                const nextSlot = c.availabilitySlots[0];
                return (
                  <Card key={c.id} className="flex flex-col border-[#D7E1EF] bg-[#F4F7FC]">
                    <CardContent className="flex flex-1 flex-col p-6">
                      <div className="flex items-start gap-4">
                        <img
                          src={c.avatarUrl || "/avatars/counselor-farhana.svg"}
                          alt={c.user.fullName}
                          className="h-16 w-16 rounded-[12px] border border-[#D7E1EF] bg-white object-cover shadow-sm"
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

                      <div className="mt-4 flex-1 space-y-1.5 border-t border-[#D7E1EF] pt-4 text-xs">
                        <p className="font-semibold text-[#263449]">{c.specialization}</p>
                        <p className="line-clamp-2 leading-relaxed text-[#62738C]">{c.bio}</p>
                      </div>

                      <div className="mt-4 rounded-[8px] bg-white p-3 text-xs text-[#62738C] border border-[#D7E1EF]">
                        <span className="font-semibold text-[#263449]">Next Open Slot:</span>{" "}
                        {nextSlot
                          ? formatDateTime(nextSlot.startTime)
                          : "Check directory for schedule"}
                      </div>

                      <div className="mt-4 pt-1">
                        <Link
                          href={bookHref}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-[#173D78] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2457A6]"
                        >
                          <CalendarPlus className="h-4 w-4" />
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

        {/* 6. Three-Step How It Works Section */}
        <section className="py-16 sm:py-20" id="how-it-works">
          <div className="mc-container">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2457A6]">
                Simple Process
              </p>
              <h2 className="mt-1 font-heading text-2xl font-bold text-[#173D78] sm:text-3xl">
                How MindCare works
              </h2>
              <p className="mt-1 text-sm text-[#62738C]">
                Three clear steps to connect with confidential university mental health support.
              </p>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {howItWorksSteps.map((item) => (
                <div
                  key={item.step}
                  className="rounded-[14px] border border-[#D7E1EF] bg-white p-6 shadow-sm"
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#173D78] text-sm font-bold text-white">
                    {item.step}
                  </span>
                  <h3 className="mt-4 font-heading text-base font-bold text-[#263449]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#62738C]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. Strong Appointment CTA */}
        <section className="pb-16 sm:pb-20">
          <div className="mc-container">
            <div className="rounded-[16px] bg-[#173D78] px-8 py-12 text-white shadow-elevated sm:px-14 sm:py-16">
              <div className="max-w-3xl space-y-4">
                <span className="inline-flex items-center gap-2 rounded-[8px] bg-white/10 px-3 py-1 text-xs font-semibold text-[#E8F0FC]">
                  <CalendarPlus className="h-3.5 w-3.5 text-[#E8F0FC]" />
                  Your Well-Being Matters
                </span>

                <h2 className="font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
                  Take the first step toward clarity and support today.
                </h2>

                <p className="text-sm leading-relaxed text-[#E8F0FC]/95 sm:text-base">
                  Connect one-on-one with a dedicated East West University counselor in a safe,
                  confidential, and respectful setting.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-3">
                  <Link
                    href={bookHref}
                    className="inline-flex items-center gap-2 rounded-[10px] bg-white px-5 py-3 text-sm font-semibold text-[#173D78] transition-colors hover:bg-[#E8F0FC]"
                  >
                    <CalendarPlus className="h-4 w-4" />
                    Book an Appointment
                  </Link>
                  <Link
                    href="/services"
                    className="inline-flex items-center gap-2 rounded-[10px] border border-white/40 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                  >
                    Explore Services
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className="pt-4 text-xs text-[#E8F0FC]/80">
                  <p className="inline-flex items-center gap-1.5">
                    <PhoneCall className="h-3.5 w-3.5 text-[#E8F0FC]" />
                    <span>Immediate Crisis? {rules.emergencyNotice}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 8. Footer */}
      <PublicFooter config={rules} />
    </div>
  );
}
