import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  generateAnonymousCaseCredentials,
  getAnonymousSession,
  hashPassword,
  requireApiUser,
  setAnonymousCookie,
} from "@/lib/auth";
import { anonymousRequestSchema } from "@/lib/validation";
import { createNotification, getSchedulingRules, logActivity } from "@/lib/activity";
import { ROLES } from "@/lib/constants";

export async function GET() {
  const user = await requireApiUser([ROLES.STUDENT]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const anonSession = await getAnonymousSession();
  if (!anonSession) {
    return NextResponse.json({ activeCase: null });
  }

  const reqRecord = await prisma.counselingRequest.findFirst({
    where: {
      id: anonSession.requestId,
      anonymousCaseCode: anonSession.caseCode,
      isAnonymous: true,
      studentId: null,
    },
    include: {
      counselor: {
        include: { user: { select: { fullName: true } } },
      },
      messages: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          senderRole: true,
          body: true,
          createdAt: true,
        },
      },
    },
  });

  if (!reqRecord) {
    return NextResponse.json({ activeCase: null });
  }

  return NextResponse.json({
    activeCase: {
      id: reqRecord.id,
      anonymousCaseCode: reqRecord.anonymousCaseCode,
      topic: reqRecord.topic,
      urgency: reqRecord.urgency,
      preferredMode: reqRecord.preferredMode,
      description: reqRecord.description,
      status: reqRecord.status,
      rejectionReason: reqRecord.rejectionReason,
      counselorNotes: reqRecord.counselorNotes,
      counselorName: reqRecord.counselor?.user.fullName ?? "Pending Counselor Assignment",
      createdAt: reqRecord.createdAt,
      messages: reqRecord.messages,
    },
  });
}

export async function POST(request: Request) {
  // Require authenticated EWU student to prevent external spam,
  // but DO NOT store user.id or studentProfile.id on the created CounselingRequest!
  const user = await requireApiUser([ROLES.STUDENT]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rules = await getSchedulingRules();
  if (!rules.allowAnonymousRequests) {
    return NextResponse.json(
      { error: "Anonymous requests are currently disabled by campus administration." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = anonymousRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid anonymous request" },
        { status: 400 }
      );
    }

    let assignedCounselorId = parsed.data.counselorId || null;
    if (assignedCounselorId) {
      const exists = await prisma.counselorProfile.findFirst({
        where: { id: assignedCounselorId, user: { isActive: true } },
      });
      if (!exists) assignedCounselorId = null;
    }

    // If no counselor chosen, assign the active counselor with fewest open requests for triage
    if (!assignedCounselorId) {
      const fallback = await prisma.counselorProfile.findFirst({
        where: { user: { isActive: true }, isAcceptingNew: true },
        orderBy: { createdAt: "asc" },
      });
      assignedCounselorId = fallback?.id ?? null;
    }

    const { caseCode, passcode } = generateAnonymousCaseCredentials();
    const anonymousTokenHash = await hashPassword(passcode);

    const created = await prisma.counselingRequest.create({
      data: {
        // PRIVACY INVARIANT: studentId is explicitly null so database holds zero identity link.
        studentId: null,
        counselorId: assignedCounselorId,
        isAnonymous: true,
        anonymousCaseCode: caseCode,
        anonymousTokenHash,
        topic: parsed.data.topic,
        urgency: parsed.data.urgency,
        preferredMode: parsed.data.preferredMode,
        description: parsed.data.description,
        status: "PENDING",
      },
    });

    await setAnonymousCookie(created.id, caseCode);

    if (assignedCounselorId) {
      const counselor = await prisma.counselorProfile.findUnique({
        where: { id: assignedCounselorId },
      });
      if (counselor) {
        await createNotification({
          userId: counselor.userId,
          title: "New Anonymous Support Request",
          message: `Anonymous case ${caseCode} (${parsed.data.urgency}) is awaiting review.`,
          type: "REQUEST",
          link: "/counselor/requests",
        });
      }
    }

    // Log without actorId to preserve anonymity in audit log
    await logActivity({
      actorId: null,
      actorRole: "ANONYMOUS_STUDENT",
      action: "ANONYMOUS_REQUEST_CREATED",
      entityType: "CounselingRequest",
      entityId: created.id,
      details: `Anonymous case ${caseCode} submitted.`,
    });

    return NextResponse.json(
      {
        caseCode,
        passcode,
        requestId: created.id,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Anonymous request error:", error);
    return NextResponse.json(
      { error: "Unable to create anonymous counseling request." },
      { status: 500 }
    );
  }
}
