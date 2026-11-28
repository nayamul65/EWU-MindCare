import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { studentProfileUpdateSchema } from "@/lib/validation";
import { ROLES } from "@/lib/constants";

export async function PATCH(request: Request) {
  const user = await requireApiUser([ROLES.STUDENT]);
  if (!user || !user.studentProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = studentProfileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid profile data" },
      { status: 400 }
    );
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { fullName: parsed.data.fullName },
    }),
    prisma.studentProfile.update({
      where: { id: user.studentProfile.id },
      data: {
        department: parsed.data.department,
        semester: parsed.data.semester,
        phone: parsed.data.phone || null,
        emergencyContactName: parsed.data.emergencyContactName || null,
        emergencyContactRelation: parsed.data.emergencyContactRelation || null,
        preferredLanguage: parsed.data.preferredLanguage,
        emailNotifications: parsed.data.emailNotifications,
      },
    }),
  ]);

  return NextResponse.json({ ok: true });
}
