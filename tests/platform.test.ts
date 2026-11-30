import { describe, it, expect } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  generateAnonymousCaseCredentials,
  hashPassword,
  signAnonymousSession,
  verifyAnonymousSession,
  verifyPassword,
} from "@/lib/auth";
import {
  registerSchema,
  bookAppointmentSchema,
  heroSlideSchema,
  adminEditStudentSchema,
  adminEditCounselorSchema,
} from "@/lib/validation";
import { generateSummaryPdf } from "@/lib/pdf";
import { validateSlotForStudent } from "@/lib/scheduling";
import { checkRateLimit, resetRateLimitStore } from "@/lib/rate-limit";
import { mimeTypeMatchesMagicBytes } from "@/lib/upload";

describe("EWU MindCare Security & Privacy", () => {
  it("hashes passwords securely and never stores plaintext", async () => {
    const plain = "StudentCare#2026";
    const hash = await hashPassword(plain);
    expect(hash).not.toBe(plain);
    expect(hash.startsWith("$2")).toBe(true);
    expect(await verifyPassword(plain, hash)).toBe(true);
    expect(await verifyPassword("WrongPass123", hash)).toBe(false);
  });

  it("signs and verifies anonymous session tokens and rejects tampering", () => {
    const token = signAnonymousSession("req_123", "ANON-AB12-CD34");
    const verified = verifyAnonymousSession(token);
    expect(verified).toEqual({ requestId: "req_123", caseCode: "ANON-AB12-CD34" });

    const tampered = `${token.slice(0, -2)}xx`;
    expect(verifyAnonymousSession(tampered)).toBeNull();
  });

  it("validates registration and booking inputs with Zod", () => {
    const weak = registerSchema.safeParse({
      fullName: "Test Student",
      email: "test@std.ewu.edu.bd",
      studentIdNumber: "2024-1-60-001",
      department: "CSE",
      semester: "Fall 2026",
      password: "weak",
      confirmPassword: "weak",
    });
    expect(weak.success).toBe(false);

    const invalidBooking = bookAppointmentSchema.safeParse({
      counselorId: "c1",
      slotId: "s1",
      mode: "ONLINE",
      reason: "short",
    });
    expect(invalidBooking.success).toBe(false);
  });
});

describe("EWU MindCare PDF Report Generation", () => {
  it("generates a valid PDF binary from real summary payload", async () => {
    const bytes = await generateSummaryPdf({
      generatedAt: "2026-11-29 02:30:00",
      generatedBy: "Nadia Rahman",
      reportTitle: "System Summary Report",
      dateRangeLabel: "All Recorded Dates",
      overview: {
        totalStudents: 2,
        activeStudents: 2,
        totalCounselors: 3,
        activeCounselors: 3,
        totalAppointments: 4,
        pendingAppointments: 1,
        confirmedAppointments: 1,
        completedAppointments: 2,
        cancelledOrRejectedAppointments: 0,
        anonymousRequestsCount: 1,
      },
      counselorActivity: [
        {
          counselorName: "Dr. Farhana Rahman",
          specialization: "Academic Stress",
          totalSessions: 2,
          completedSessions: 1,
          openSlots: 4,
          averageRating: "5.0",
        },
      ],
      monthlyTrends: [{ month: "Nov 2026", bookings: 4, completed: 2 }],
    });

    expect(bytes.length).toBeGreaterThan(500);
    const header = Buffer.from(bytes.slice(0, 5)).toString("ascii");
    expect(header).toBe("%PDF-");
  });
});

describe("EWU MindCare Database & Anonymous Privacy Invariant", () => {
  it("contains seeded users, counselors, slots, appointments, and rules", async () => {
    const [users, counselors, slots, appointments, rules] = await Promise.all([
      prisma.user.count(),
      prisma.counselorProfile.count(),
      prisma.availabilitySlot.count(),
      prisma.appointment.count(),
      prisma.schedulingRule.findUnique({ where: { id: "default" } }),
    ]);

    expect(users).toBeGreaterThanOrEqual(6);
    expect(counselors).toBeGreaterThanOrEqual(3);
    expect(slots).toBeGreaterThanOrEqual(10);
    expect(appointments).toBeGreaterThanOrEqual(4);
    expect(rules).not.toBeNull();
  });

  it("enforces zero identity linkage in DB for anonymous requests and messages", async () => {
    const counselor = await prisma.counselorProfile.findFirst();
    expect(counselor).not.toBeNull();

    const { caseCode, passcode } = generateAnonymousCaseCredentials();
    const tokenHash = await hashPassword(passcode);

    const created = await prisma.counselingRequest.create({
      data: {
        studentId: null,
        counselorId: counselor!.id,
        isAnonymous: true,
        anonymousCaseCode: caseCode,
        anonymousTokenHash: tokenHash,
        topic: "Test Anonymous Privacy Isolation",
        urgency: "ROUTINE",
        preferredMode: "ONLINE",
        description: "Automated test verifying that studentId and senderId remain null.",
        status: "PENDING",
      },
    });

    const msg = await prisma.message.create({
      data: {
        counselingRequestId: created.id,
        senderId: null,
        senderRole: "ANONYMOUS_STUDENT",
        body: "Anonymous follow-up verification message.",
      },
    });

    expect(created.studentId).toBeNull();
    expect(msg.senderId).toBeNull();

    // Clean up test records
    await prisma.counselingRequest.delete({ where: { id: created.id } });
  });
});

describe("EWU MindCare Hero Slideshow & Validation", () => {
  it("validates hero slide input with Zod", () => {
    const valid = heroSlideSchema.safeParse({
      title: "Support for Your Student Well-Being",
      description: "Confidential, compassionate psychological counseling designed around university life.",
      imageUrl: "/images/slides/student-wellbeing.jpg",
      altText: "University students collaborating in calm library",
      buttonText: "Book an Appointment",
      buttonUrl: "/student/book",
      secondaryButtonText: "Explore Services",
      secondaryButtonUrl: "/services",
      displayOrder: "1",
      isActive: true,
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.displayOrder).toBe(1);
    }

    const invalid = heroSlideSchema.safeParse({
      title: "ab", // min 3
      description: "shrt", // min 5
      imageUrl: "",
      altText: "",
    });
    expect(invalid.success).toBe(false);
  });

  it("stores and queries active dynamic hero slides in database in order", async () => {
    const slides = await prisma.heroSlide.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: "asc" },
    });

    expect(slides.length).toBeGreaterThanOrEqual(4);
    for (let i = 0; i < slides.length - 1; i++) {
      expect(slides[i].displayOrder).toBeLessThanOrEqual(slides[i + 1].displayOrder);
    }
    expect(slides[0].imageUrl).toMatch(/^\/(images|uploads)\/slides\//);
  });
});

describe("EWU MindCare Phase 2 Stabilization & Security", () => {
  it("enforces scheduling rules and student overlap on reschedule validation", async () => {
    const student = await prisma.studentProfile.findFirst();
    const counselor = await prisma.counselorProfile.findFirst({
      include: { user: true },
    });
    const rules = await prisma.schedulingRule.findUnique({ where: { id: "default" } });
    expect(student).not.toBeNull();
    expect(counselor).not.toBeNull();
    expect(rules).not.toBeNull();

    const now = Date.now();
    const inPersonSlot = await prisma.availabilitySlot.create({
      data: {
        counselorId: counselor!.id,
        startTime: new Date(now + 1000 * 60 * 60 * 48),
        endTime: new Date(now + 1000 * 60 * 60 * 49),
        mode: "IN_PERSON",
        isBooked: false,
        isActive: true,
      },
    });
    const tooSoonSlot = await prisma.availabilitySlot.create({
      data: {
        counselorId: counselor!.id,
        startTime: new Date(now + 1000 * 60 * 15),
        endTime: new Date(now + 1000 * 60 * 65),
        mode: "EITHER",
        isBooked: false,
        isActive: true,
      },
    });
    const conflictingAppt = await prisma.appointment.create({
      data: {
        studentId: student!.id,
        counselorId: counselor!.id,
        scheduledStart: inPersonSlot.startTime,
        scheduledEnd: inPersonSlot.endTime,
        mode: "ONLINE",
        status: "CONFIRMED",
        reason: "Temporary overlap check appointment",
      },
    });

    try {
      // 1. Mode mismatch rejected
      const modeRes = await prisma.$transaction((tx) =>
        validateSlotForStudent({
          tx,
          studentId: student!.id,
          counselorId: counselor!.id,
          slotId: inPersonSlot.id,
          mode: "ONLINE",
          rules: rules!,
        })
      );
      expect(modeRes.ok).toBe(false);
      if (!modeRes.ok) expect(modeRes.status).toBe(400);

      // 2. minAdvanceBookingHours enforced
      const advanceRes = await prisma.$transaction((tx) =>
        validateSlotForStudent({
          tx,
          studentId: student!.id,
          counselorId: counselor!.id,
          slotId: tooSoonSlot.id,
          mode: "ONLINE",
          rules: { ...rules!, minAdvanceBookingHours: 2 },
        })
      );
      expect(advanceRes.ok).toBe(false);
      if (!advanceRes.ok) expect(advanceRes.status).toBe(400);

      // 3. allowSameDayBooking enforced
      const sameDayRes = await prisma.$transaction((tx) =>
        validateSlotForStudent({
          tx,
          studentId: student!.id,
          counselorId: counselor!.id,
          slotId: tooSoonSlot.id,
          mode: "ONLINE",
          rules: { ...rules!, minAdvanceBookingHours: 0, allowSameDayBooking: false },
        })
      );
      expect(sameDayRes.ok).toBe(false);
      if (!sameDayRes.ok) expect(sameDayRes.status).toBe(400);

      // 4. Student overlap rejected when not excluded
      const overlapRes = await prisma.$transaction((tx) =>
        validateSlotForStudent({
          tx,
          studentId: student!.id,
          counselorId: counselor!.id,
          slotId: inPersonSlot.id,
          mode: "IN_PERSON",
          rules: rules!,
        })
      );
      expect(overlapRes.ok).toBe(false);
      if (!overlapRes.ok) expect(overlapRes.status).toBe(409);

      // 5. Excluding the same appointment ID allows validation to pass
      const excludedRes = await prisma.$transaction((tx) =>
        validateSlotForStudent({
          tx,
          studentId: student!.id,
          counselorId: counselor!.id,
          slotId: inPersonSlot.id,
          mode: "IN_PERSON",
          rules: rules!,
          excludeAppointmentId: conflictingAppt.id,
        })
      );
      expect(excludedRes.ok).toBe(true);
    } finally {
      await prisma.appointment.delete({ where: { id: conflictingAppt.id } }).catch(() => {});
      await prisma.availabilitySlot.deleteMany({
        where: { id: { in: [inPersonSlot.id, tooSoonSlot.id] } },
      });
    }
  });

  it("aggregates counselor ratings across more than 10 reviews", async () => {
    const student = await prisma.studentProfile.findFirst();
    const counselor = await prisma.counselorProfile.findFirst();
    expect(student).not.toBeNull();
    expect(counselor).not.toBeNull();

    const baseline = await prisma.review.aggregate({
      where: { counselorId: counselor!.id },
      _avg: { rating: true },
      _count: { _all: true },
    });

    const createdApptIds: string[] = [];
    const baseTime = Date.now() + 1000 * 60 * 60 * 24 * 30;
    try {
      for (let i = 0; i < 11; i++) {
        const appt = await prisma.appointment.create({
          data: {
            studentId: student!.id,
            counselorId: counselor!.id,
            scheduledStart: new Date(baseTime + i * 3600000),
            scheduledEnd: new Date(baseTime + i * 3600000 + 3000000),
            mode: "ONLINE",
            status: "COMPLETED",
            reason: `Rating aggregation test session ${i}`,
          },
        });
        createdApptIds.push(appt.id);
        await prisma.review.create({
          data: {
            appointmentId: appt.id,
            studentId: student!.id,
            counselorId: counselor!.id,
            rating: i % 2 === 0 ? 5 : 4,
            comment: "Helpful session for aggregation test.",
          },
        });
      }

      const grouped = await prisma.review.groupBy({
        by: ["counselorId"],
        where: { counselorId: counselor!.id },
        _avg: { rating: true },
        _count: { _all: true },
      });
      expect(grouped.length).toBe(1);
      expect(grouped[0]._count._all).toBe(baseline._count._all + 11);
      expect(grouped[0]._count._all).toBeGreaterThan(10);
      expect(grouped[0]._avg.rating).not.toBeNull();
    } finally {
      await prisma.review.deleteMany({ where: { appointmentId: { in: createdApptIds } } });
      await prisma.appointment.deleteMany({ where: { id: { in: createdApptIds } } });
    }
  });

  it("rejects invalid admin edit payloads via Zod schemas", () => {
    const badStudent = adminEditStudentSchema.safeParse({
      id: "stu_1",
      action: "edit",
      fullName: "A",
      department: "X",
    });
    expect(badStudent.success).toBe(false);

    const badCounselor = adminEditCounselorSchema.safeParse({
      id: "coun_1",
      action: "edit",
      fullName: "Dr. Valid Name",
      title: "Counselor",
      specialization: "Stress",
      bio: "Too short bio",
    });
    expect(badCounselor.success).toBe(false);
  });

  it("enforces in-memory rate limiting and resets cleanly", () => {
    resetRateLimitStore();
    const now = 1_700_000_000_000;
    const key = "login:test:127.0.0.1";

    expect(checkRateLimit(key, 3, 60_000, now).allowed).toBe(true);
    expect(checkRateLimit(key, 3, 60_000, now + 1000).allowed).toBe(true);
    expect(checkRateLimit(key, 3, 60_000, now + 2000).allowed).toBe(true);

    const blocked = checkRateLimit(key, 3, 60_000, now + 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // After window expires, requests are allowed again
    expect(checkRateLimit(key, 3, 60_000, now + 61_000).allowed).toBe(true);
  });

  it("validates image magic bytes and rejects spoofed MIME types", () => {
    const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webpBytes = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
    ]);
    const fakeScriptBytes = Buffer.from("<svg><script>alert(1)</script></svg>");

    expect(mimeTypeMatchesMagicBytes("image/jpeg", jpegBytes)).toBe("jpeg");
    expect(mimeTypeMatchesMagicBytes("image/png", pngBytes)).toBe("png");
    expect(mimeTypeMatchesMagicBytes("image/webp", webpBytes)).toBe("webp");

    // Spoofed MIME or non-image payload rejected
    expect(mimeTypeMatchesMagicBytes("image/png", jpegBytes)).toBeNull();
    expect(mimeTypeMatchesMagicBytes("image/jpeg", fakeScriptBytes)).toBeNull();
  });
});

