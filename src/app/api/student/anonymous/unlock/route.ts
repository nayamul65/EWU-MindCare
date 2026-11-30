import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser, setAnonymousCookie, verifyPassword } from "@/lib/auth";
import { unlockAnonymousSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { ROLES } from "@/lib/constants";

const UNLOCK_WINDOW_MS = 15 * 60 * 1000;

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

  const ip = getClientIp(request);
  const ipLimit = checkRateLimit(`anon-unlock:ip:${ip}`, 20, UNLOCK_WINDOW_MS);
  const caseLimit = checkRateLimit(
    `anon-unlock:case:${ip}:${parsed.data.caseCode}`,
    10,
    UNLOCK_WINDOW_MS
  );
  if (!ipLimit.allowed || !caseLimit.allowed) {
    const retryAfter = Math.max(ipLimit.retryAfterSeconds, caseLimit.retryAfterSeconds);
    return NextResponse.json(
      { error: "Too many unlock attempts. Please wait a few minutes before trying again." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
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
