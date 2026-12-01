import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireApiUser } from "@/lib/auth";
import { adminCreateAdminSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";
import { ROLES } from "@/lib/constants";

export async function GET() {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admins = await prisma.user.findMany({
    where: { role: ROLES.ADMIN },
    select: {
      id: true,
      fullName: true,
      email: true,
      isActive: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ admins });
}

export async function POST(request: Request) {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = adminCreateAdminSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid administrator details" },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 }
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const created = await prisma.user.create({
    data: {
      email: parsed.data.email,
      fullName: parsed.data.fullName,
      passwordHash,
      role: ROLES.ADMIN,
      isActive: true,
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  await logActivity({
    actorId: user.id,
    actorRole: ROLES.ADMIN,
    action: "ADMIN_CREATED",
    entityType: "User",
    entityId: created.id,
    details: `Provisioned administrator account for ${created.email}.`,
  });

  return NextResponse.json({ admin: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { id, action } = body as { id?: string; action?: "toggle_active" };
  if (!id || action !== "toggle_active") {
    return NextResponse.json(
      { error: "Administrator ID and valid action are required" },
      { status: 400 }
    );
  }

  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, role: true, isActive: true },
  });
  if (!target || target.role !== ROLES.ADMIN) {
    return NextResponse.json({ error: "Administrator account not found" }, { status: 404 });
  }

  const nextActive = !target.isActive;
  if (!nextActive) {
    const activeAdminCount = await prisma.user.count({
      where: { role: ROLES.ADMIN, isActive: true },
    });
    if (activeAdminCount <= 1) {
      return NextResponse.json(
        { error: "Cannot deactivate the last active administrator." },
        { status: 400 }
      );
    }
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: target.id },
      data: { isActive: nextActive },
    }),
    ...(nextActive ? [] : [prisma.session.deleteMany({ where: { userId: target.id } })]),
  ]);

  await logActivity({
    actorId: user.id,
    actorRole: ROLES.ADMIN,
    action: nextActive ? "ADMIN_ACTIVATED" : "ADMIN_DEACTIVATED",
    entityType: "User",
    entityId: target.id,
    details: target.email,
  });

  return NextResponse.json({ ok: true, isActive: nextActive });
}
