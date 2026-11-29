import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { logActivity } from "@/lib/activity";
import { heroSlideSchema } from "@/lib/validation";

export async function GET() {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const slides = await prisma.heroSlide.findMany({
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ slides });
}

export async function POST(request: Request) {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = heroSlideSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      title,
      description,
      imageUrl,
      altText,
      buttonText,
      buttonUrl,
      secondaryButtonText,
      secondaryButtonUrl,
      displayOrder,
      isActive,
      publishStart,
      publishEnd,
    } = parsed.data;

    // If displayOrder not specified or 0, set to max + 1
    let order = displayOrder;
    if (!order || order <= 0) {
      const highestOrder = await prisma.heroSlide.findFirst({
        orderBy: { displayOrder: "desc" },
        select: { displayOrder: true },
      });
      order = (highestOrder?.displayOrder ?? 0) + 1;
    }

    const slide = await prisma.heroSlide.create({
      data: {
        title,
        description,
        imageUrl,
        altText,
        buttonText,
        buttonUrl,
        secondaryButtonText: secondaryButtonText || null,
        secondaryButtonUrl: secondaryButtonUrl || null,
        displayOrder: order,
        isActive,
        publishStart: publishStart ? new Date(publishStart) : null,
        publishEnd: publishEnd ? new Date(publishEnd) : null,
      },
    });

    await logActivity({
      actorId: user.id,
      actorRole: ROLES.ADMIN,
      action: "HERO_SLIDE_CREATED",
      entityType: "HeroSlide",
      entityId: slide.id,
      details: `Created hero slide: "${slide.title}" at order ${slide.displayOrder}`,
    });

    return NextResponse.json({ success: true, slide }, { status: 201 });
  } catch (error) {
    console.error("Failed to create slide:", error);
    return NextResponse.json(
      { error: "Failed to create slide" },
      { status: 500 }
    );
  }
}
