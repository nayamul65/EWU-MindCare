import { describe, it, expect } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  generateAnonymousCaseCredentials,
  hashPassword,
  signAnonymousSession,
  verifyAnonymousSession,
  verifyPassword,
} from "@/lib/auth";
import { registerSchema, bookAppointmentSchema, heroSlideSchema } from "@/lib/validation";
import { generateSummaryPdf } from "@/lib/pdf";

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

