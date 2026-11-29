import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { logActivity } from "@/lib/activity";
import { heroSlideSchema } from "@/lib/validation";
import { unlink } from "fs/promises";
import path from "path";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.heroSlide.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Slide not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = heroSlideSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data: Record<string, unknown> = { ...parsed.data };
    if ("publishStart" in data) {
      data.publishStart = data.publishStart ? new Date(data.publishStart as string) : null;
    }
    if ("publishEnd" in data) {
      data.publishEnd = data.publishEnd ? new Date(data.publishEnd as string) : null;
    }

    const updated = await prisma.heroSlide.update({
      where: { id },
      data,
    });

    await logActivity({
      actorId: user.id,
      actorRole: ROLES.ADMIN,
      action: "HERO_SLIDE_UPDATED",
      entityType: "HeroSlide",
      entityId: id,
      details: `Updated hero slide: "${updated.title}"`,
    });

    return NextResponse.json({ success: true, slide: updated });
  } catch (error) {
    console.error("Failed to update slide:", error);
    return NextResponse.json(
      { error: "Failed to update slide" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.heroSlide.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Slide not found" }, { status: 404 });
  }

  try {
    await prisma.heroSlide.delete({ where: { id } });

    // If custom uploaded image in uploads/slides, attempt cleanup safely
    if (existing.imageUrl.startsWith("/uploads/slides/")) {
      const filename = path.basename(existing.imageUrl);
      const filePath = path.join(process.cwd(), "public", "uploads", "slides", filename);
      unlink(filePath).catch(() => {
        // Ignore file removal errors if file was already deleted or moved
      });
    }

    await logActivity({
      actorId: user.id,
      actorRole: ROLES.ADMIN,
      action: "HERO_SLIDE_DELETED",
      entityType: "HeroSlide",
      entityId: id,
      details: `Deleted hero slide: "${existing.title}"`,
    });

    return NextResponse.json({ success: true, message: "Slide deleted successfully" });
  } catch (error) {
    console.error("Failed to delete slide:", error);
    return NextResponse.json(
      { error: "Failed to delete slide" },
      { status: 500 }
    );
  }
}
