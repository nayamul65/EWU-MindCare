import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validation";
import { createSession, hashPassword, setSessionCookie } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { ROLE_HOME_ROUTES, ROLES } from "@/lib/constants";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration details" },
        { status: 400 }
      );
    }

    const { fullName, email, studentIdNumber, department, semester, phone, password } = parsed.data;

    const existingEmail = await prisma.user.findUnique({ where: { email } });
    if (existingEmail) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const existingStudentId = await prisma.studentProfile.findUnique({
      where: { studentIdNumber },
    });
    if (existingStudentId) {
      return NextResponse.json(
        { error: "This Student ID is already registered." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    // Public registration strictly creates STUDENT accounts only.
    const user = await prisma.user.create({
      data: {
        email,
        fullName,
        passwordHash,
        role: ROLES.STUDENT,
        isActive: true,
        studentProfile: {
          create: {
            studentIdNumber,
            department,
            semester,
            phone: phone || null,
          },
        },
      },
      include: { studentProfile: true },
    });

    const { token, expiresAt } = await createSession(user.id);
    await setSessionCookie(token, expiresAt);

    await logActivity({
      actorId: user.id,
      actorRole: ROLES.STUDENT,
      action: "STUDENT_REGISTERED",
      entityType: "User",
      entityId: user.id,
      details: `Student registered (${studentIdNumber}).`,
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
        },
        redirectTo: ROLE_HOME_ROUTES.STUDENT,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Unable to complete registration. Please try again." },
      { status: 500 }
    );
  }
}
