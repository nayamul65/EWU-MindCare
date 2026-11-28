import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAnonymousSession, requireApiUser } from "@/lib/auth";
import { messageSchema } from "@/lib/validation";
import { createNotification } from "@/lib/activity";
import { ROLES } from "@/lib/constants";

export async function GET(request: Request) {
  const user = await requireApiUser([ROLES.STUDENT, ROLES.COUNSELOR]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const appointmentId = searchParams.get("appointmentId");
  const counselingRequestId = searchParams.get("counselingRequestId");

  if (appointmentId) {
    const appt = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        student: { include: { user: { select: { id: true, fullName: true } } } },
        counselor: { include: { user: { select: { id: true, fullName: true } } } },
      },
    });
    if (!appt) {
      return NextResponse.json({ error: "Appointment thread not found" }, { status: 404 });
    }
    const isParticipant =
      (user.role === ROLES.STUDENT && appt.studentId === user.studentProfile?.id) ||
      (user.role === ROLES.COUNSELOR && appt.counselorId === user.counselorProfile?.id);
    if (!isParticipant) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const messages = await prisma.message.findMany({
      where: { appointmentId },
      orderBy: { createdAt: "asc" },
    });

    // Mark incoming messages as read
    const oppositeRole = user.role === ROLES.STUDENT ? "COUNSELOR" : "STUDENT";
    await prisma.message.updateMany({
      where: { appointmentId, senderRole: oppositeRole, isRead: false },
      data: { isRead: true },
    });

    return NextResponse.json({ messages });
  }

  if (counselingRequestId) {
    const reqRecord = await prisma.counselingRequest.findUnique({
      where: { id: counselingRequestId },
    });
    if (!reqRecord) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }

    let authorized = false;
    if (user.role === ROLES.COUNSELOR && reqRecord.counselorId === user.counselorProfile?.id) {
      authorized = true;
    } else if (user.role === ROLES.STUDENT) {
      if (reqRecord.studentId && reqRecord.studentId === user.studentProfile?.id) {
        authorized = true;
      } else if (reqRecord.isAnonymous) {
        const anonSession = await getAnonymousSession();
        if (anonSession && anonSession.requestId === reqRecord.id) {
          authorized = true;
        }
      }
    }

    if (!authorized) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const messages = await prisma.message.findMany({
      where: { counselingRequestId },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        senderRole: true,
        body: true,
        isRead: true,
        createdAt: true,
      },
    });

    if (user.role === ROLES.COUNSELOR) {
      await prisma.message.updateMany({
        where: {
          counselingRequestId,
          senderRole: { in: ["STUDENT", "ANONYMOUS_STUDENT"] },
          isRead: false,
        },
        data: { isRead: true },
      });
    } else {
      await prisma.message.updateMany({
        where: { counselingRequestId, senderRole: "COUNSELOR", isRead: false },
        data: { isRead: true },
      });
    }

    return NextResponse.json({ messages });
  }

  // Otherwise return thread summaries for the current user
  if (user.role === ROLES.STUDENT && user.studentProfile) {
    const appointments = await prisma.appointment.findMany({
      where: { studentId: user.studentProfile.id },
      include: {
        counselor: { include: { user: { select: { fullName: true } } } },
        messages: { orderBy: { createdAt: "desc" }, take: 1 },
        _count: {
          select: {
            messages: { where: { senderRole: "COUNSELOR", isRead: false } },
          },
        },
      },
      orderBy: { scheduledStart: "desc" },
    });

    const threads = appointments.map((a) => ({
      type: "APPOINTMENT" as const,
      id: a.id,
      title: a.counselor.user.fullName,
      subtitle: a.reason,
      status: a.status,
      scheduledStart: a.scheduledStart,
      lastMessage: a.messages[0] ?? null,
      unreadCount: a._count.messages,
    }));

    return NextResponse.json({ threads });
  }

  if (user.role === ROLES.COUNSELOR && user.counselorProfile) {
    const [appointments, anonRequests] = await Promise.all([
      prisma.appointment.findMany({
        where: { counselorId: user.counselorProfile.id },
        include: {
          student: { include: { user: { select: { fullName: true } } } },
          messages: { orderBy: { createdAt: "desc" }, take: 1 },
          _count: {
            select: {
              messages: { where: { senderRole: "STUDENT", isRead: false } },
            },
          },
        },
        orderBy: { scheduledStart: "desc" },
      }),
      prisma.counselingRequest.findMany({
        where: {
          counselorId: user.counselorProfile.id,
          isAnonymous: true,
        },
        include: {
          messages: { orderBy: { createdAt: "desc" }, take: 1 },
          _count: {
            select: {
              messages: { where: { senderRole: "ANONYMOUS_STUDENT", isRead: false } },
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
    ]);

    const threads = [
      ...appointments.map((a) => ({
        type: "APPOINTMENT" as const,
        id: a.id,
        title: a.student.user.fullName,
        subtitle: a.reason,
        status: a.status,
        scheduledStart: a.scheduledStart,
        lastMessage: a.messages[0] ?? null,
        unreadCount: a._count.messages,
      })),
      ...anonRequests.map((r) => ({
        type: "ANONYMOUS_REQUEST" as const,
        id: r.id,
        title: `Anonymous Case (${r.anonymousCaseCode})`,
        subtitle: r.topic,
        status: r.status,
        scheduledStart: r.createdAt,
        lastMessage: r.messages[0] ?? null,
        unreadCount: r._count.messages,
      })),
    ];

    return NextResponse.json({ threads });
  }

  return NextResponse.json({ threads: [] });
}

export async function POST(request: Request) {
  const user = await requireApiUser([ROLES.STUDENT, ROLES.COUNSELOR]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = messageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Message content is invalid" },
      { status: 400 }
    );
  }

  const { appointmentId, counselingRequestId, body: messageBody } = parsed.data;
  if (!appointmentId && !counselingRequestId) {
    return NextResponse.json({ error: "Target thread is required" }, { status: 400 });
  }

  if (appointmentId) {
    const appt = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        student: { include: { user: true } },
        counselor: { include: { user: true } },
      },
    });
    if (!appt) {
      return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    }

    const isStudent = user.role === ROLES.STUDENT && appt.studentId === user.studentProfile?.id;
    const isCounselor =
      user.role === ROLES.COUNSELOR && appt.counselorId === user.counselorProfile?.id;
    if (!isStudent && !isCounselor) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const created = await prisma.message.create({
      data: {
        appointmentId: appt.id,
        senderId: user.id,
        senderRole: user.role,
        body: messageBody,
        isRead: false,
      },
    });

    const recipientUserId = isStudent ? appt.counselor.userId : appt.student.userId;
    await createNotification({
      userId: recipientUserId,
      title: "New Message",
      message: `${user.fullName} sent a new message regarding an appointment.`,
      type: "MESSAGE",
      link: isStudent ? "/counselor/messages" : "/student/messages",
    });

    return NextResponse.json({ message: created }, { status: 201 });
  }

  if (counselingRequestId) {
    const reqRecord = await prisma.counselingRequest.findUnique({
      where: { id: counselingRequestId },
      include: { counselor: true },
    });
    if (!reqRecord) {
      return NextResponse.json({ error: "Request thread not found" }, { status: 404 });
    }

    if (user.role === ROLES.COUNSELOR) {
      if (reqRecord.counselorId !== user.counselorProfile?.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const created = await prisma.message.create({
        data: {
          counselingRequestId: reqRecord.id,
          senderId: user.id,
          senderRole: "COUNSELOR",
          body: messageBody,
          isRead: false,
        },
      });
      return NextResponse.json({ message: created }, { status: 201 });
    }

    // Student replying on an anonymous request must prove possession of anonymous case cookie
    if (reqRecord.isAnonymous) {
      const anonSession = await getAnonymousSession();
      if (!anonSession || anonSession.requestId !== reqRecord.id) {
        return NextResponse.json({ error: "Unlock your anonymous case first." }, { status: 403 });
      }
      const created = await prisma.message.create({
        data: {
          counselingRequestId: reqRecord.id,
          // PRIVACY: senderId must remain NULL on anonymous student messages
          senderId: null,
          senderRole: "ANONYMOUS_STUDENT",
          body: messageBody,
          isRead: false,
        },
      });
      if (reqRecord.counselor) {
        await createNotification({
          userId: reqRecord.counselor.userId,
          title: "Anonymous Case Reply",
          message: `New reply on anonymous case ${reqRecord.anonymousCaseCode}.`,
          type: "MESSAGE",
          link: "/counselor/messages",
        });
      }
      return NextResponse.json({ message: created }, { status: 201 });
    }
  }

  return NextResponse.json({ error: "Invalid message target" }, { status: 400 });
}
