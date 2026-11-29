import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { logActivity } from "@/lib/activity";
import { reorderHeroSlidesSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = reorderHeroSlidesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { slideIds } = parsed.data;

    // Run updates in a transaction
    await prisma.$transaction(
      slideIds.map((id, index) =>
        prisma.heroSlide.update({
          where: { id },
          data: { displayOrder: index + 1 },
        })
      )
    );

    await logActivity({
      actorId: user.id,
      actorRole: ROLES.ADMIN,
      action: "HERO_SLIDES_REORDERED",
      entityType: "HeroSlide",
      details: `Reordered ${slideIds.length} hero slides.`,
    });

    const slides = await prisma.heroSlide.findMany({
      orderBy: { displayOrder: "asc" },
    });

    return NextResponse.json({ success: true, slides });
  } catch (error) {
    console.error("Failed to reorder slides:", error);
    return NextResponse.json(
      { error: "Failed to reorder slides" },
      { status: 500 }
    );
  }
}
