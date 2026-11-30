import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSchedulingRules } from "@/lib/activity";

export async function GET() {
  const rules = await getSchedulingRules();
  const minStart = new Date(Date.now() + rules.minAdvanceBookingHours * 60 * 60 * 1000);

  const [counselors, reviewAggregates] = await Promise.all([
    prisma.counselorProfile.findMany({
      where: {
        user: { isActive: true },
      },
      include: {
        user: {
          select: { id: true, fullName: true, email: true },
        },
        availabilitySlots: {
          where: {
            isActive: true,
            isBooked: false,
            startTime: { gte: minStart },
          },
          orderBy: { startTime: "asc" },
          take: 40,
        },
        reviews: {
          select: {
            id: true,
            rating: true,
            comment: true,
            isAnonymousDisplay: true,
            createdAt: true,
            student: {
              select: { user: { select: { fullName: true } } },
            },
          },
          orderBy: { createdAt: "desc" },
          take: 3,
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.review.groupBy({
      by: ["counselorId"],
      _avg: { rating: true },
      _count: { _all: true },
    }),
  ]);

  const ratingMap = new Map(
    reviewAggregates.map((agg) => [
      agg.counselorId,
      {
        averageRating:
          agg._avg.rating !== null ? Number(agg._avg.rating.toFixed(1)) : null,
        reviewCount: agg._count._all,
      },
    ])
  );

  const formatted = counselors.map((c) => {
    const stats = ratingMap.get(c.id);

    return {
      id: c.id,
      userId: c.user.id,
      fullName: c.user.fullName,
      title: c.title,
      specialization: c.specialization,
      bio: c.bio,
      qualifications: c.qualifications,
      languages: c.languages,
      yearsExperience: c.yearsExperience,
      avatarUrl: c.avatarUrl,
      officeLocation: c.officeLocation,
      isAcceptingNew: c.isAcceptingNew,
      averageRating: stats?.averageRating ?? null,
      reviewCount: stats?.reviewCount ?? 0,
      recentReviews: c.reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        authorName: r.isAnonymousDisplay ? "Anonymous Student" : r.student.user.fullName,
        createdAt: r.createdAt,
      })),
      availableSlots: c.availabilitySlots,
    };
  });

  return NextResponse.json({ counselors: formatted, rules });
}
