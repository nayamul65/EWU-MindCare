import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { reviewSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";
import { ROLES } from "@/lib/constants";

export async function GET() {
  const user = await requireApiUser([ROLES.STUDENT]);
  if (!user || !user.studentProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const studentId = user.studentProfile.id;

  const reviews = await prisma.review.findMany({
    where: { studentId },
    include: {
      counselor: { include: { user: { select: { fullName: true } } } },
      appointment: { select: { scheduledStart: true, mode: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const eligibleAppointments = await prisma.appointment.findMany({
    where: {
      studentId,
      status: "COMPLETED",
      review: null,
    },
    include: {
      counselor: { include: { user: { select: { fullName: true } } } },
    },
    orderBy: { scheduledStart: "desc" },
  });

  return NextResponse.json({ reviews, eligibleAppointments });
}

export async function POST(request: Request) {
  const user = await requireApiUser([ROLES.STUDENT]);
  if (!user || !user.studentProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid review submission" },
      { status: 400 }
    );
  }

  const appointment = await prisma.appointment.findUnique({
    where: { id: parsed.data.appointmentId },
    include: { review: true },
  });

  if (!appointment || appointment.studentId !== user.studentProfile.id) {
    return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
  }
  if (appointment.status !== "COMPLETED") {
    return NextResponse.json(
      { error: "Reviews can only be submitted for completed appointments." },
      { status: 400 }
    );
  }
  if (appointment.review) {
    return NextResponse.json(
      { error: "You have already submitted a review for this appointment." },
      { status: 409 }
    );
  }

  const review = await prisma.review.create({
    data: {
      appointmentId: appointment.id,
      studentId: user.studentProfile.id,
      counselorId: appointment.counselorId,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      isAnonymousDisplay: parsed.data.isAnonymousDisplay,
    },
  });

  await logActivity({
    actorId: user.id,
    actorRole: ROLES.STUDENT,
    action: "REVIEW_SUBMITTED",
    entityType: "Review",
    entityId: review.id,
  });

  return NextResponse.json({ review }, { status: 201 });
}

export async function DELETE(request: Request) {
  const user = await requireApiUser([ROLES.STUDENT]);
  if (!user || !user.studentProfile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Review ID is required" }, { status: 400 });
  }

  const review = await prisma.review.findUnique({ where: { id } });
  if (!review || review.studentId !== user.studentProfile.id) {
    return NextResponse.json({ error: "Review not found" }, { status: 404 });
  }

  await prisma.review.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
