import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireApiUser } from "@/lib/auth";
import { adminCreateCounselorSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";
import { ROLES } from "@/lib/constants";

export async function GET() {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const counselors = await prisma.user.findMany({
    where: { role: ROLES.COUNSELOR },
    select: {
      id: true,
      fullName: true,
      email: true,
      isActive: true,
      createdAt: true,
      counselorProfile: {
        include: {
          _count: {
            select: {
              appointments: true,
              availabilitySlots: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ counselors });
}

export async function POST(request: Request) {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = adminCreateCounselorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid counselor details" },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const created = await prisma.user.create({
    data: {
      email: parsed.data.email,
      fullName: parsed.data.fullName,
      passwordHash,
      role: ROLES.COUNSELOR,
      isActive: true,
      counselorProfile: {
        create: {
          title: parsed.data.title,
          specialization: parsed.data.specialization,
          bio: parsed.data.bio,
          qualifications: parsed.data.qualifications || null,
          languages: parsed.data.languages,
          yearsExperience: parsed.data.yearsExperience,
          officeLocation: parsed.data.officeLocation || null,
          avatarUrl: parsed.data.avatarUrl || "/avatars/counselor-farhana.svg",
          isAcceptingNew: true,
        },
      },
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      counselorProfile: true,
    },
  });

  await logActivity({
    actorId: user.id,
    actorRole: ROLES.ADMIN,
    action: "COUNSELOR_CREATED",
    entityType: "User",
    entityId: created.id,
    details: `Provisioned counselor account for ${created.email}.`,
  });

  return NextResponse.json({ counselor: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { id, action, fullName, title, specialization, bio, officeLocation, isAcceptingNew } =
    body as {
      id?: string;
      action?: "toggle_active" | "edit";
      fullName?: string;
      title?: string;
      specialization?: string;
      bio?: string;
      officeLocation?: string;
      isAcceptingNew?: boolean;
    };

  if (!id || !action) {
    return NextResponse.json({ error: "Counselor user ID and action are required" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({
    where: { id },
    include: { counselorProfile: true },
  });
  if (!target || target.role !== ROLES.COUNSELOR || !target.counselorProfile) {
    return NextResponse.json({ error: "Counselor not found" }, { status: 404 });
  }

  if (action === "toggle_active") {
    const nextActive = !target.isActive;
    await prisma.$transaction([
      prisma.user.update({
        where: { id: target.id },
        data: { isActive: nextActive },
      }),
      ...(nextActive
        ? []
        : [prisma.session.deleteMany({ where: { userId: target.id } })]),
    ]);

    await logActivity({
      actorId: user.id,
      actorRole: ROLES.ADMIN,
      action: nextActive ? "COUNSELOR_ACTIVATED" : "COUNSELOR_DEACTIVATED",
      entityType: "User",
      entityId: target.id,
    });

    return NextResponse.json({ ok: true, isActive: nextActive });
  }

  if (action === "edit") {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: target.id },
        data: { fullName: fullName?.trim() || target.fullName },
      }),
      prisma.counselorProfile.update({
        where: { id: target.counselorProfile.id },
        data: {
          title: title?.trim() || target.counselorProfile.title,
          specialization: specialization?.trim() || target.counselorProfile.specialization,
          bio: bio?.trim() || target.counselorProfile.bio,
          officeLocation:
            officeLocation !== undefined ? officeLocation.trim() || null : target.counselorProfile.officeLocation,
          isAcceptingNew:
            typeof isAcceptingNew === "boolean"
              ? isAcceptingNew
              : target.counselorProfile.isAcceptingNew,
        },
      }),
    ]);

    await logActivity({
      actorId: user.id,
      actorRole: ROLES.ADMIN,
      action: "COUNSELOR_UPDATED",
      entityType: "User",
      entityId: target.id,
    });

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
