import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSchedulingRules } from "@/lib/activity";

export async function GET() {
  const rules = await getSchedulingRules();
  const minStart = new Date(Date.now() + rules.minAdvanceBookingHours * 60 * 60 * 1000);

  const counselors = await prisma.counselorProfile.findMany({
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
        take: 10,
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const formatted = counselors.map((c) => {
    const totalReviews = c.reviews.length;
    const avgRating =
      totalReviews > 0
        ? Number((c.reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1))
        : null;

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
      averageRating: avgRating,
      reviewCount: totalReviews,
      availableSlots: c.availabilitySlots,
    };
  });

  return NextResponse.json({ counselors: formatted, rules });
}
