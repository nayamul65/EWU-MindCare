import Link from "next/link";
import { CalendarDays, MapPin, Languages, Star } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getSchedulingRules } from "@/lib/activity";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CounselorsPage() {
  const [user, rules, counselors] = await Promise.all([
    getCurrentUser(),
    getSchedulingRules(),
    prisma.counselorProfile.findMany({
      where: { user: { isActive: true } },
      include: {
        user: { select: { fullName: true } },
        availabilitySlots: {
          where: { isActive: true, isBooked: false, startTime: { gte: new Date() } },
          orderBy: { startTime: "asc" },
          take: 4,
        },
        reviews: {
          select: {
            id: true,
            rating: true,
            comment: true,
            isAnonymousDisplay: true,
            createdAt: true,
            student: { select: { user: { select: { fullName: true } } } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const bookHref = user?.role === "STUDENT" ? "/student/book" : "/login?next=/student/book";

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FC]">
      <PublicNavbar currentUserRole={user?.role ?? null} />
      <main className="flex-1 py-12 sm:py-16">
        <div className="mc-container space-y-8">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2457A6]">
              Our Counselors
            </p>
            <h1 className="font-heading text-3xl font-bold text-[#173D78] sm:text-4xl">
              Qualified support professionals at EWU MindCare
            </h1>
            <p className="text-base text-[#62738C]">
              All counselor profiles, specializations, and upcoming time slots below reflect live
              records in our database.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {counselors.map((c) => {
              const avgRating =
                c.reviews.length > 0
                  ? (c.reviews.reduce((s, r) => s + r.rating, 0) / c.reviews.length).toFixed(1)
                  : null;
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
                        <h2 className="font-heading text-lg font-bold text-[#263449]">
                          {c.user.fullName}
                        </h2>
                        <p className="text-xs font-medium text-[#2457A6]">{c.title}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <Badge tone={c.isAcceptingNew ? "success" : "neutral"}>
                            {c.isAcceptingNew ? "Accepting New" : "Not Accepting"}
                          </Badge>
                          {avgRating && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#263449]">
                              <Star className="h-3.5 w-3.5 text-[#2457A6]" />
                              {avgRating} ({c.reviews.length})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2 border-t border-[#D7E1EF] pt-4">
                      <p className="text-sm font-semibold text-[#173D78]">{c.specialization}</p>
                      {c.qualifications && (
                        <p className="text-xs font-medium text-[#62738C]">{c.qualifications}</p>
                      )}
                      <p className="text-sm leading-relaxed text-[#62738C]">{c.bio}</p>
                    </div>

                    <div className="mt-4 space-y-1.5 text-xs text-[#62738C]">
                      <p className="flex items-center gap-2">
                        <Languages className="h-4 w-4 text-[#2457A6]" />
                        <span>{c.languages}</span>
                      </p>
                      {c.officeLocation && (
                        <p className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-[#2457A6]" />
                          <span>{c.officeLocation}</span>
                        </p>
                      )}
                    </div>

                    <div className="mt-4 rounded-[10px] border border-[#D7E1EF] bg-[#F4F7FC] p-3.5">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-[#263449]">
                        <CalendarDays className="h-3.5 w-3.5 text-[#2457A6]" />
                        Upcoming Open Slots ({c.availabilitySlots.length})
                      </p>
                      {c.availabilitySlots.length === 0 ? (
                        <p className="mt-1.5 text-xs text-[#62738C]">
                          No immediate open slots listed.
                        </p>
                      ) : (
                        <ul className="mt-2 space-y-1 text-xs text-[#62738C]">
                          {c.availabilitySlots.slice(0, 3).map((slot) => (
                            <li key={slot.id}>{formatDateTime(slot.startTime)}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {c.reviews.length > 0 && (
                      <div className="mt-4 space-y-2 rounded-[10px] border border-[#D7E1EF] bg-white p-3.5">
                        <p className="text-xs font-semibold text-[#263449]">Recent Student Feedback</p>
                        <div className="space-y-2">
                          {c.reviews.slice(0, 2).map((rev) => (
                            <div key={rev.id} className="border-t border-[#D7E1EF] pt-2 first:border-t-0 first:pt-0">
                              <div className="flex items-center justify-between text-[11px] font-medium text-[#173D78]">
                                <span>
                                  {rev.isAnonymousDisplay
                                    ? "Anonymous Student"
                                    : rev.student.user.fullName}
                                </span>
                                <span className="inline-flex items-center gap-0.5">
                                  <Star className="h-3 w-3 text-[#2457A6]" />
                                  {rev.rating}/5
                                </span>
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-xs text-[#62738C]">
                                {rev.comment}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-5 pt-1">
                      <Link
                        href={bookHref}
                        className="inline-flex w-full items-center justify-center rounded-[10px] bg-[#173D78] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2457A6]"
                      >
                        Book with {c.user.fullName.split(" ")[0]}
                      </Link>
                    </div>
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
