import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { adminEditStudentSchema } from "@/lib/validation";
import { ROLES } from "@/lib/constants";

export async function GET(request: Request) {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim().toLowerCase() ?? "";
  const status = searchParams.get("status") ?? "ALL";

  const students = await prisma.user.findMany({
    where: {
      role: ROLES.STUDENT,
      ...(status === "ACTIVE" ? { isActive: true } : status === "INACTIVE" ? { isActive: false } : {}),
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      isActive: true,
      createdAt: true,
      studentProfile: {
        select: {
          id: true,
          studentIdNumber: true,
          department: true,
          semester: true,
          phone: true,
          _count: {
            select: { appointments: true },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const filtered = query
    ? students.filter(
        (s) =>
          s.fullName.toLowerCase().includes(query) ||
          s.email.toLowerCase().includes(query) ||
          (s.studentProfile?.studentIdNumber.toLowerCase().includes(query) ?? false) ||
          (s.studentProfile?.department?.toLowerCase().includes(query) ?? false)
      )
    : students;

  return NextResponse.json({ students: filtered });
}

export async function PATCH(request: Request) {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { id, action } = body as {
    id?: string;
    action?: "toggle_active" | "edit";
  };

  if (!id || !action) {
    return NextResponse.json({ error: "Student ID and action are required" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({
    where: { id },
    include: { studentProfile: true },
  });
  if (!target || target.role !== ROLES.STUDENT) {
    return NextResponse.json({ error: "Student account not found" }, { status: 404 });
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
      action: nextActive ? "STUDENT_REACTIVATED" : "STUDENT_DEACTIVATED",
      entityType: "User",
      entityId: target.id,
      details: `${target.email} (${target.studentProfile?.studentIdNumber ?? ""})`,
    });

    return NextResponse.json({ ok: true, isActive: nextActive });
  }

  if (action === "edit") {
    const parsed = adminEditStudentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid student details" },
        { status: 400 }
      );
    }
    await prisma.$transaction([
      prisma.user.update({
        where: { id: target.id },
        data: { fullName: parsed.data.fullName },
      }),
      ...(target.studentProfile
        ? [
            prisma.studentProfile.update({
              where: { id: target.studentProfile.id },
              data: {
                department: parsed.data.department || target.studentProfile.department,
                semester: parsed.data.semester || target.studentProfile.semester,
              },
            }),
          ]
        : []),
    ]);

    await logActivity({
      actorId: user.id,
      actorRole: ROLES.ADMIN,
      action: "STUDENT_UPDATED",
      entityType: "User",
      entityId: target.id,
    });

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
