import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { createNotification, logActivity } from "@/lib/activity";
import { ROLES } from "@/lib/constants";

export async function GET() {
  const user = await requireApiUser([ROLES.COUNSELOR]);
  if (!user || !user.counselorProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const requests = await prisma.counselingRequest.findMany({
    where: { counselorId: user.counselorProfile.id },
    include: {
      student: {
        include: {
          user: { select: { fullName: true, email: true } },
        },
      },
      appointment: {
        select: { id: true, scheduledStart: true, scheduledEnd: true, status: true, mode: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Never serialize student identity for anonymous requests
  const safeRequests = requests.map((r) => ({
    id: r.id,
    isAnonymous: r.isAnonymous,
    anonymousCaseCode: r.anonymousCaseCode,
    studentLabel: r.isAnonymous
      ? `Anonymous Student (${r.anonymousCaseCode})`
      : r.student?.user.fullName ?? "Student",
    studentMeta: r.isAnonymous
      ? "Identity protected — no student record linked"
      : `${r.student?.studentIdNumber ?? ""} · ${r.student?.department ?? ""}`,
    topic: r.topic,
    urgency: r.urgency,
    preferredMode: r.preferredMode,
    description: r.description,
    status: r.status,
    rejectionReason: r.rejectionReason,
    counselorNotes: r.counselorNotes,
    appointment: r.appointment,
    createdAt: r.createdAt,
  }));

  return NextResponse.json({ requests: safeRequests });
}

export async function PATCH(request: Request) {
  const user = await requireApiUser([ROLES.COUNSELOR]);
  if (!user || !user.counselorProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { id, action, reason, counselorNotes } = body as {
    id?: string;
    action?: "accept" | "reject" | "in_review" | "close";
    reason?: string;
    counselorNotes?: string;
  };

  if (!id || !action) {
    return NextResponse.json({ error: "Request ID and action are required" }, { status: 400 });
  }

  const reqRecord = await prisma.counselingRequest.findUnique({
    where: { id },
    include: {
      appointment: true,
      student: true,
    },
  });

  if (!reqRecord || reqRecord.counselorId !== user.counselorProfile.id) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }

  if (action === "reject" && (!reason || reason.trim().length < 5)) {
    return NextResponse.json(
      { error: "Please provide a clear rejection reason (at least 5 characters)." },
      { status: 400 }
    );
  }

  if (action === "accept") {
    await prisma.$transaction(async (tx) => {
      await tx.counselingRequest.update({
        where: { id: reqRecord.id },
        data: {
          status: "ACCEPTED",
          counselorNotes: counselorNotes?.trim() || reqRecord.counselorNotes,
        },
      });
      if (reqRecord.appointment) {
        await tx.appointment.update({
          where: { id: reqRecord.appointment.id },
          data: { status: "CONFIRMED" },
        });
      }
    });

    if (!reqRecord.isAnonymous && reqRecord.student) {
      await createNotification({
        userId: reqRecord.student.userId,
        title: "Counseling Request Accepted",
        message: `${user.fullName} accepted your counseling request.`,
        type: "REQUEST",
        link: "/student/appointments",
      });
    }
  } else if (action === "reject") {
    await prisma.$transaction(async (tx) => {
      await tx.counselingRequest.update({
        where: { id: reqRecord.id },
        data: {
          status: "REJECTED",
          rejectionReason: reason!.trim(),
        },
      });
      if (reqRecord.appointment) {
        if (reqRecord.appointment.slotId) {
          await tx.availabilitySlot.update({
            where: { id: reqRecord.appointment.slotId },
            data: { isBooked: false },
          });
        }
        await tx.appointment.update({
          where: { id: reqRecord.appointment.id },
          data: {
            status: "REJECTED",
            rejectionReason: reason!.trim(),
            slotId: null,
          },
        });
      }
    });

    if (!reqRecord.isAnonymous && reqRecord.student) {
      await createNotification({
        userId: reqRecord.student.userId,
        title: "Counseling Request Declined",
        message: `${user.fullName} was unable to accept your request. Reason: ${reason!.trim()}`,
        type: "REQUEST",
        link: "/student/appointments",
      });
    }
  } else if (action === "in_review") {
    await prisma.counselingRequest.update({
      where: { id: reqRecord.id },
      data: {
        status: "IN_REVIEW",
        counselorNotes: counselorNotes?.trim() || reqRecord.counselorNotes,
      },
    });
  } else if (action === "close") {
    await prisma.counselingRequest.update({
      where: { id: reqRecord.id },
      data: {
        status: "CLOSED",
        counselorNotes: counselorNotes?.trim() || reqRecord.counselorNotes,
      },
    });
  }

  await logActivity({
    actorId: user.id,
    actorRole: ROLES.COUNSELOR,
    action: `REQUEST_${action.toUpperCase()}`,
    entityType: "CounselingRequest",
    entityId: reqRecord.id,
  });

  return NextResponse.json({ ok: true });
}
