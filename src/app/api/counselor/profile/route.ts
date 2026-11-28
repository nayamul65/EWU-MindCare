import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { counselorProfileUpdateSchema } from "@/lib/validation";
import { ROLES } from "@/lib/constants";

export async function PATCH(request: Request) {
  const user = await requireApiUser([ROLES.COUNSELOR]);
  if (!user || !user.counselorProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = counselorProfileUpdateSchema.safeParse(body);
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
    prisma.counselorProfile.update({
      where: { id: user.counselorProfile.id },
      data: {
        title: parsed.data.title,
        specialization: parsed.data.specialization,
        bio: parsed.data.bio,
        qualifications: parsed.data.qualifications || null,
        languages: parsed.data.languages,
        yearsExperience: parsed.data.yearsExperience,
        officeLocation: parsed.data.officeLocation || null,
        avatarUrl: parsed.data.avatarUrl || null,
        isAcceptingNew: parsed.data.isAcceptingNew,
      },
    }),
  ]);

  return NextResponse.json({ ok: true });
}
