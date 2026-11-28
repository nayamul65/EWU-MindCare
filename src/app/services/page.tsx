import Link from "next/link";
import {
  HeartHandshake,
  BookOpenCheck,
  Shield,
  Users,
  MessageSquare,
  CalendarDays,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getSchedulingRules } from "@/lib/activity";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

const detailedServices = [
  {
    icon: HeartHandshake,
    title: "Individual Psychological Counseling",
    summary: "Private 1-on-1 counseling sessions tailored to personal emotional well-being.",
    points: [
      "Anxiety, persistent stress, and overwhelm",
      "Low mood, motivation struggles, and grief",
      "Self-confidence and emotional regulation",
    ],
  },
  {
    icon: BookOpenCheck,
    title: "Academic & Exam Stress Support",
    summary: "Practical strategies to help students thrive through demanding university terms.",
    points: [
      "Exam anxiety and presentation nervousness",
      "Procrastination and structured study routines",
      "Recovering from academic burnout",
    ],
  },
  {
    icon: Shield,
    title: "Anonymous Support Requests",
    summary: "Identity-protected initial counseling requests without student ID linkage.",
    points: [
      "No student record linked in the database",
      "Case-code and passcode protected follow-up",
      "Clear disclosure of privacy scope and limits",
    ],
  },
  {
    icon: Users,
    title: "Interpersonal & Transition Guidance",
    summary: "Navigate campus life, relationships, and family expectations constructively.",
    points: [
      "First-year campus adjustment and homesickness",
      "Peer, roommate, and family communication",
      "Career transition stress and decision clarity",
    ],
  },
  {
    icon: CalendarDays,
    title: "Flexible Online & In-Person Scheduling",
    summary: "Choose a session mode that matches your comfort and schedule.",
    points: [
      "Real-time counselor availability slots",
      "Automated conflict and double-booking prevention",
      "Structured rescheduling and cancellation support",
    ],
  },
  {
    icon: MessageSquare,
    title: "Secure Counselor Messaging",
    summary: "Follow up on scheduled appointments inside an access-controlled portal.",
    points: [
      "Direct communication restricted to your assigned counselor",
      "Timestamped history with unread indicators",
      "Protected against unauthorized cross-role access",
    ],
  },
];

export default async function ServicesPage() {
  const [user, rules] = await Promise.all([getCurrentUser(), getSchedulingRules()]);
  const bookHref = user?.role === "STUDENT" ? "/student/book" : "/login?next=/student/book";

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FC]">
      <PublicNavbar currentUserRole={user?.role ?? null} />
      <main className="flex-1 py-12 sm:py-16">
        <div className="mc-container space-y-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2457A6]">
                Counseling Services
              </p>
              <h1 className="font-heading text-3xl font-bold text-[#173D78] sm:text-4xl">
                Comprehensive support built around student needs.
              </h1>
              <p className="text-base text-[#62738C]">
                Standard sessions are configured for {rules.defaultDurationMinutes} minutes and can
                be booked in-person or online based on counselor availability.
              </p>
            </div>
            <Link
              href={bookHref}
              className="inline-flex items-center justify-center rounded-[10px] bg-[#173D78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2457A6]"
            >
              Book an Appointment
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {detailedServices.map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.title}>
                  <CardContent className="space-y-4 p-6">
                    <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#E8F0FC] text-[#173D78]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-heading text-lg font-semibold text-[#263449]">
                        {s.title}
                      </h2>
                      <p className="mt-1.5 text-sm text-[#62738C]">{s.summary}</p>
                    </div>
                    <ul className="space-y-1.5 border-t border-[#D7E1EF] pt-3 text-xs text-[#263449]">
                      {s.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2457A6]" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </main>
      <PublicFooter config={rules} />
    </div>
  );
}
