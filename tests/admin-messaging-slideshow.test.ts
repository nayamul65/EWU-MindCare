import { describe, it, expect, vi, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import { resetRateLimitStore } from "@/lib/rate-limit";
import { buildCsvForReport, generateSummaryPdf, type ReportSummaryPayload } from "@/lib/pdf";

const cookieJar = new Map<
  string,
  { value: string; options?: Record<string, unknown> }
>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const entry = cookieJar.get(name);
      return entry ? { name, value: entry.value } : undefined;
    },
    set: (name: string, value: string, options?: Record<string, unknown>) => {
      cookieJar.set(name, { value, options });
    },
    delete: (name: string) => {
      cookieJar.delete(name);
    },
  }),
}));

import { POST as loginPost } from "@/app/api/auth/login/route";
import { POST as reportsPost } from "@/app/api/admin/reports/route";
import { POST as adminsPost, PATCH as adminsPatch } from "@/app/api/admin/admins/route";
import { GET as messagesGet, POST as messagesPost } from "@/app/api/messages/route";
import { GET as notificationsGet, PATCH as notificationsPatch } from "@/app/api/notifications/route";
import { POST as slideshowPost } from "@/app/api/admin/slideshow/route";

function jsonReq(url: string, method: string, body?: unknown) {
  return new Request(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": "127.0.0.88",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

const samplePayloadBase: Omit<ReportSummaryPayload, "reportType" | "reportTitle"> = {
  generatedAt: "2026-12-02 01:00:00",
  generatedBy: "Nadia Rahman",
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
  monthlyTrends: [{ month: "Dec 2026", bookings: 4, completed: 2 }],
};

describe("Phase 4 — Reports, Admin Provisioning, Messaging, Notifications & Slideshow", () => {
  beforeEach(() => {
    cookieJar.clear();
    resetRateLimitStore();
  });

  it("varies CSV and PDF outputs by reportType and includes monthlyTrends in CSV", async () => {
    const overviewCsv = buildCsvForReport({
      ...samplePayloadBase,
      reportType: "OVERVIEW_SUMMARY",
      reportTitle: "System Counseling Activity & Operations Report",
    });
    expect(overviewCsv).toContain("Section,Metric,Value,Extra");
    expect(overviewCsv).toContain("Counselor Name,Specialization");
    expect(overviewCsv).toContain("Month,Total Bookings,Completed Sessions");
    expect(overviewCsv).toContain("Dec 2026,4,2");

    const counselorCsv = buildCsvForReport({
      ...samplePayloadBase,
      reportType: "COUNSELOR_ACTIVITY",
      reportTitle: "Counselor Activity & Workload Report",
    });
    expect(counselorCsv).toContain("Counselor Name,Specialization");
    expect(counselorCsv).not.toContain("Month,Total Bookings");

    const trendsCsv = buildCsvForReport({
      ...samplePayloadBase,
      reportType: "BOOKING_TRENDS",
      reportTitle: "Appointment Booking Trends Report",
    });
    expect(trendsCsv).toContain("Month,Total Bookings,Completed Sessions");
    expect(trendsCsv).not.toContain("Counselor Name,Specialization");

    const counselorPdf = await generateSummaryPdf({
      ...samplePayloadBase,
      reportType: "COUNSELOR_ACTIVITY",
      reportTitle: "Counselor Activity & Workload Report",
    });
    expect(Buffer.from(counselorPdf.slice(0, 5)).toString("ascii")).toBe("%PDF-");

    // Verify POST /api/admin/reports persists Report record
    await loginPost(
      jsonReq("http://localhost/api/auth/login", "POST", {
        email: "admin@mindcare.ewu.edu.bd",
        password: "AdminMindCare#2026",
      })
    );
    const res = await reportsPost(
      jsonReq("http://localhost/api/admin/reports", "POST", {
        format: "CSV",
        reportType: "BOOKING_TRENDS",
      })
    );
    expect(res.status).toBe(200);
    const csvText = await res.text();
    expect(csvText).toContain("Month,Total Bookings,Completed Sessions");
    expect(csvText).not.toContain("Counselor Name,Specialization");
  });

  it("provisions new admin accounts securely and prevents deactivating the last active admin", async () => {
    await loginPost(
      jsonReq("http://localhost/api/auth/login", "POST", {
        email: "admin@mindcare.ewu.edu.bd",
        password: "AdminMindCare#2026",
      })
    );

    const primaryAdmin = await prisma.user.findUnique({
      where: { email: "admin@mindcare.ewu.edu.bd" },
    });
    expect(primaryAdmin).not.toBeNull();

    // If only 1 active admin exists, deactivating it must be blocked
    const activeAdmins = await prisma.user.count({
      where: { role: "ADMIN", isActive: true },
    });
    if (activeAdmins === 1) {
      const blockRes = await adminsPatch(
        jsonReq("http://localhost/api/admin/admins", "PATCH", {
          id: primaryAdmin!.id,
          action: "toggle_active",
        })
      );
      expect(blockRes.status).toBe(400);
    }

    const tempEmail = `phase4.admin.${Date.now()}@mindcare.ewu.edu.bd`;
    const createRes = await adminsPost(
      jsonReq("http://localhost/api/admin/admins", "POST", {
        fullName: "Phase Four Admin",
        email: tempEmail,
        password: "AdminPass#2026",
      })
    );
    const created = await createRes.json();
    try {
      expect(createRes.status).toBe(201);
      expect(created.admin.role).toBe("ADMIN");
      expect(created.admin.passwordHash).toBeUndefined();

      // Duplicate email rejected
      const dupRes = await adminsPost(
        jsonReq("http://localhost/api/admin/admins", "POST", {
          fullName: "Duplicate Admin",
          email: tempEmail,
          password: "AdminPass#2026",
        })
      );
      expect(dupRes.status).toBe(409);

      // Deactivating the second admin succeeds while primary remains active
      const deactRes = await adminsPatch(
        jsonReq("http://localhost/api/admin/admins", "PATCH", {
          id: created.admin.id,
          action: "toggle_active",
        })
      );
      expect(deactRes.status).toBe(200);
    } finally {
      await prisma.user.deleteMany({ where: { email: tempEmail } });
    }
  });

  it("blocks unauthorized users from reading/posting messages and scopes notifications to owner", async () => {
    const ayesha = await prisma.user.findUnique({
      where: { email: "ayesha.student@std.ewu.edu.bd" },
      include: { studentProfile: true },
    });
    const appt = await prisma.appointment.findFirst({
      where: { studentId: ayesha!.studentProfile!.id },
    });
    expect(appt).not.toBeNull();

    // Second student cannot read or post in Ayesha's appointment thread
    await loginPost(
      jsonReq("http://localhost/api/auth/login", "POST", {
        email: "rafiul.student@std.ewu.edu.bd",
        password: "StudentCare#2026",
      })
    );
    const readAsRafiul = await messagesGet(
      new Request(`http://localhost/api/messages?appointmentId=${appt!.id}`)
    );
    expect(readAsRafiul.status).toBe(403);

    const postAsRafiul = await messagesPost(
      jsonReq("http://localhost/api/messages", "POST", {
        appointmentId: appt!.id,
        body: "Unauthorized student message",
      })
    );
    expect(postAsRafiul.status).toBe(403);

    // Notification scoping: Rafiul cannot mark Ayesha's notification as read
    const ayeshaNotif = await prisma.notification.create({
      data: {
        userId: ayesha!.id,
        title: "Scoped Notification Test",
        message: "Belongs strictly to Ayesha.",
        type: "INFO",
        isRead: false,
      },
    });
    try {
      const rafiulNotifsRes = await notificationsGet();
      expect(rafiulNotifsRes.status).toBe(200);
      const rafiulNotifsData = await rafiulNotifsRes.json();
      expect(
        rafiulNotifsData.notifications.some((n: { id: string }) => n.id === ayeshaNotif.id)
      ).toBe(false);

      await notificationsPatch(
        jsonReq("http://localhost/api/notifications", "PATCH", { id: ayeshaNotif.id })
      );
      const stillUnread = await prisma.notification.findUnique({
        where: { id: ayeshaNotif.id },
      });
      expect(stillUnread?.isRead).toBe(false);
    } finally {
      await prisma.notification.delete({ where: { id: ayeshaNotif.id } }).catch(() => {});
    }
  });

  it("enforces ADMIN-only slideshow management and filters public slides by active & publish window", async () => {
    await loginPost(
      jsonReq("http://localhost/api/auth/login", "POST", {
        email: "ayesha.student@std.ewu.edu.bd",
        password: "StudentCare#2026",
      })
    );
    const studentSlideRes = await slideshowPost(
      jsonReq("http://localhost/api/admin/slideshow", "POST", {
        title: "Unauthorized Slide",
        description: "Students must not be able to create hero slides.",
        imageUrl: "/images/slides/student-wellbeing.jpg",
        altText: "Unauthorized alt text",
      })
    );
    expect(studentSlideRes.status).toBe(401);

    // Verify expired/inactive slides are excluded from public homepage query
    const now = new Date();
    const expiredSlide = await prisma.heroSlide.create({
      data: {
        title: "Expired Slide",
        description: "Should not appear in public query.",
        imageUrl: "/images/slides/student-wellbeing.jpg",
        altText: "Expired slide alt text",
        isActive: true,
        publishEnd: new Date(now.getTime() - 60_000),
      },
    });
    try {
      const publicSlides = await prisma.heroSlide.findMany({
        where: {
          isActive: true,
          OR: [
            { publishStart: null, publishEnd: null },
            { publishStart: { lte: now }, publishEnd: null },
            { publishStart: null, publishEnd: { gte: now } },
            { publishStart: { lte: now }, publishEnd: { gte: now } },
          ],
        },
        orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      });
      expect(publicSlides.some((s) => s.id === expiredSlide.id)).toBe(false);
      expect(publicSlides.every((s) => s.altText.length >= 3)).toBe(true);
    } finally {
      await prisma.heroSlide.delete({ where: { id: expiredSlide.id } }).catch(() => {});
    }
  });
});
