import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser, setAnonymousCookie, verifyPassword } from "@/lib/auth";
import { unlockAnonymousSchema } from "@/lib/validation";
import { ROLES } from "@/lib/constants";

export async function POST(request: Request) {
  const user = await requireApiUser([ROLES.STUDENT]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = unlockAnonymousSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Case code and passcode are required" },
      { status: 400 }
    );
  }

  const reqRecord = await prisma.counselingRequest.findFirst({
    where: {
      anonymousCaseCode: parsed.data.caseCode,
      isAnonymous: true,
      studentId: null,
    },
  });

  if (!reqRecord || !reqRecord.anonymousTokenHash) {
    return NextResponse.json(
      { error: "Invalid anonymous case code or passcode." },
      { status: 401 }
    );
  }

  const valid = await verifyPassword(parsed.data.passcode, reqRecord.anonymousTokenHash);
  if (!valid) {
    return NextResponse.json(
      { error: "Invalid anonymous case code or passcode." },
      { status: 401 }
    );
  }

  await setAnonymousCookie(reqRecord.id, reqRecord.anonymousCaseCode!);

  return NextResponse.json({ ok: true, caseCode: reqRecord.anonymousCaseCode });
}
