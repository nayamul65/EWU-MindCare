import { describe, it, expect, vi, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/auth";
import { resetRateLimitStore } from "@/lib/rate-limit";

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

import { POST as registerPost } from "@/app/api/auth/register/route";
import { POST as loginPost } from "@/app/api/auth/login/route";
import { GET as studentApptsGet } from "@/app/api/student/appointments/route";
import { PATCH as studentApptPatch } from "@/app/api/student/appointments/[id]/route";
import {
  GET as counselorRequestsGet,
  PATCH as counselorRequestsPatch,
} from "@/app/api/counselor/requests/route";
import {
  PATCH as counselorSlotPatch,
  DELETE as counselorSlotDelete,
} from "@/app/api/counselor/availability/route";
import { GET as adminApptsGet } from "@/app/api/admin/appointments/route";
import { POST as anonPost } from "@/app/api/student/anonymous/route";

function jsonReq(url: string, method: string, body?: unknown) {
  return new Request(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": "127.0.0.99",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("Phase 3 — Auth, RBAC, Cross-User Isolation & Privacy", () => {
  beforeEach(() => {
    cookieJar.clear();
    resetRateLimitStore();
  });

  it("forces STUDENT role on registration, hashes session tokens, sets httpOnly cookie, and never returns passwordHash", async () => {
    const uniqueEmail = `phase3.reg.${Date.now()}@std.ewu.edu.bd`;
    const uniqueSid = `2026-9-${String(Date.now()).slice(-5)}`;

    const res = await registerPost(
      jsonReq("http://localhost/api/auth/register", "POST", {
        fullName: "Phase Three Student",
        email: uniqueEmail,
        studentIdNumber: uniqueSid,
        department: "CSE",
        semester: "Fall 2026",
        password: "Password123",
        confirmPassword: "Password123",
        role: "ADMIN", // Attempt privilege escalation
      })
    );
    const data = await res.json();

    try {
      expect(res.status).toBe(201);
      expect(data.user.role).toBe("STUDENT");
      expect(data.user.passwordHash).toBeUndefined();

      const sessionCookie = cookieJar.get("ewu_mindcare_session");
      expect(sessionCookie).toBeDefined();
      expect(sessionCookie?.options?.httpOnly).toBe(true);
      expect(sessionCookie?.options?.sameSite).toBe("lax");

      const dbSession = await prisma.session.findUnique({
        where: { tokenHash: hashToken(sessionCookie!.value) },
      });
      expect(dbSession).not.toBeNull();
      expect(dbSession?.tokenHash).not.toBe(sessionCookie!.value);
    } finally {
      await prisma.user.deleteMany({ where: { email: uniqueEmail } });
    }
  });

  it("enforces role boundaries, cross-user isolation, and immediate session revocation on deactivation", async () => {
    const loginRes = await loginPost(
      jsonReq("http://localhost/api/auth/login", "POST", {
        email: "ayesha.student@std.ewu.edu.bd",
        password: "StudentCare#2026",
      })
    );
    expect(loginRes.status).toBe(200);
    const loginData = await loginRes.json();
    expect(loginData.user.passwordHash).toBeUndefined();
    expect(loginData.redirectTo).toBe("/student");

    // Student cannot access counselor or admin endpoints
    expect((await counselorRequestsGet()).status).toBe(401);
    expect(
      (await adminApptsGet(new Request("http://localhost/api/admin/appointments"))).status
    ).toBe(401);

    // Student cannot modify another student's appointment
    const rafiul = await prisma.user.findUnique({
      where: { email: "rafiul.student@std.ewu.edu.bd" },
      include: { studentProfile: true },
    });
    const rafiulAppt = await prisma.appointment.findFirst({
      where: { studentId: rafiul!.studentProfile!.id },
    });
    if (rafiulAppt) {
      const hijackRes = await studentApptPatch(
        jsonReq(`http://localhost/api/student/appointments/${rafiulAppt.id}`, "PATCH", {
          action: "cancel",
          reason: "Unauthorized hijack attempt",
        }),
        { params: Promise.resolve({ id: rafiulAppt.id }) }
      );
      expect(hijackRes.status).toBe(404);
    }

    // Revoking sessions (simulating admin deactivation) immediately blocks API access
    const ayesha = await prisma.user.findUnique({
      where: { email: "ayesha.student@std.ewu.edu.bd" },
    });
    await prisma.session.deleteMany({ where: { userId: ayesha!.id } });
    expect((await studentApptsGet()).status).toBe(401);
  });

  it("prevents counselors from editing/deleting another counselor's slots and enforces slot edit rules", async () => {
    const loginRes = await loginPost(
      jsonReq("http://localhost/api/auth/login", "POST", {
        email: "farhana.counselor@mindcare.ewu.edu.bd",
        password: "CounselorCare#2026",
      })
    );
    expect(loginRes.status).toBe(200);
    expect((await studentApptsGet()).status).toBe(401);

    const otherCounselor = await prisma.user.findUnique({
      where: { email: "tariqul.counselor@mindcare.ewu.edu.bd" },
      include: { counselorProfile: true },
    });
    const otherSlot = await prisma.availabilitySlot.findFirst({
      where: { counselorId: otherCounselor!.counselorProfile!.id, isBooked: false },
    });
    if (otherSlot) {
      const editOther = await counselorSlotPatch(
        jsonReq("http://localhost/api/counselor/availability", "PATCH", {
          id: otherSlot.id,
          mode: "ONLINE",
        })
      );
      expect(editOther.status).toBe(404);

      const delOther = await counselorSlotDelete(
        new Request(`http://localhost/api/counselor/availability?id=${otherSlot.id}`, {
          method: "DELETE",
        })
      );
      expect(delOther.status).toBe(404);
    }

    // Own slot time editing rejects past times
    const farhana = await prisma.user.findUnique({
      where: { email: "farhana.counselor@mindcare.ewu.edu.bd" },
      include: { counselorProfile: true },
    });
    const ownSlot = await prisma.availabilitySlot.create({
      data: {
        counselorId: farhana!.counselorProfile!.id,
        startTime: new Date(Date.now() + 1000 * 60 * 60 * 72),
        endTime: new Date(Date.now() + 1000 * 60 * 60 * 73),
        mode: "EITHER",
        isBooked: false,
        isActive: true,
      },
    });

    try {
      const pastRes = await counselorSlotPatch(
        jsonReq("http://localhost/api/counselor/availability", "PATCH", {
          id: ownSlot.id,
          startTime: new Date(Date.now() - 3600000).toISOString(),
          endTime: new Date(Date.now() + 3600000).toISOString(),
        })
      );
      expect(pastRes.status).toBe(400);

      const validEdit = await counselorSlotPatch(
        jsonReq("http://localhost/api/counselor/availability", "PATCH", {
          id: ownSlot.id,
          startTime: new Date(Date.now() + 1000 * 60 * 60 * 96).toISOString(),
          endTime: new Date(Date.now() + 1000 * 60 * 60 * 97).toISOString(),
          mode: "ONLINE",
        })
      );
      expect(validEdit.status).toBe(200);
    } finally {
      await prisma.availabilitySlot.delete({ where: { id: ownSlot.id } }).catch(() => {});
    }
  });

  it("ensures anonymous requests leak zero student identity in counselor and admin endpoints", async () => {
    await loginPost(
      jsonReq("http://localhost/api/auth/login", "POST", {
        email: "ayesha.student@std.ewu.edu.bd",
        password: "StudentCare#2026",
      })
    );

    const farhana = await prisma.user.findUnique({
      where: { email: "farhana.counselor@mindcare.ewu.edu.bd" },
      include: { counselorProfile: true },
    });

    const anonRes = await anonPost(
      jsonReq("http://localhost/api/student/anonymous", "POST", {
        counselorId: farhana!.counselorProfile!.id,
        topic: "Phase 3 Privacy Audit Test",
        urgency: "MODERATE",
        preferredMode: "ONLINE",
        description: "Testing that counselor and admin responses contain zero student identifiers.",
      })
    );
    expect(anonRes.status).toBe(201);
    const anonData = await anonRes.json();

    try {
      // Switch to counselor and inspect GET /api/counselor/requests + PATCH in_review/close
      cookieJar.clear();
      await loginPost(
        jsonReq("http://localhost/api/auth/login", "POST", {
          email: "farhana.counselor@mindcare.ewu.edu.bd",
          password: "CounselorCare#2026",
        })
      );

      const reqListRes = await counselorRequestsGet();
      expect(reqListRes.status).toBe(200);
      const reqListData = await reqListRes.json();
      const target = reqListData.requests.find(
        (r: { id: string }) => r.id === anonData.requestId
      );
      expect(target).toBeDefined();
      expect(target.isAnonymous).toBe(true);
      expect(target.studentLabel).toContain("Anonymous Student");
      expect(target.studentId).toBeUndefined();
      expect(target.student).toBeUndefined();
      expect(JSON.stringify(target)).not.toContain("ayesha");

      // Counselor can mark in_review and close
      const inReviewRes = await counselorRequestsPatch(
        jsonReq("http://localhost/api/counselor/requests", "PATCH", {
          id: anonData.requestId,
          action: "in_review",
        })
      );
      expect(inReviewRes.status).toBe(200);

      const closeRes = await counselorRequestsPatch(
        jsonReq("http://localhost/api/counselor/requests", "PATCH", {
          id: anonData.requestId,
          action: "close",
        })
      );
      expect(closeRes.status).toBe(200);

      // Admin monitoring excludes confidential reason/messages
      cookieJar.clear();
      await loginPost(
        jsonReq("http://localhost/api/auth/login", "POST", {
          email: "admin@mindcare.ewu.edu.bd",
          password: "AdminMindCare#2026",
        })
      );
      const adminRes = await adminApptsGet(
        new Request("http://localhost/api/admin/appointments")
      );
      expect(adminRes.status).toBe(200);
      const adminData = await adminRes.json();
      if (adminData.appointments.length > 0) {
        const first = adminData.appointments[0];
        expect(first.reason).toBeUndefined();
        expect(first.messages).toBeUndefined();
        expect(first.rejectionReason).toBeUndefined();
        expect(first.cancellationReason).toBeUndefined();
      }
    } finally {
      await prisma.counselingRequest
        .delete({ where: { id: anonData.requestId } })
        .catch(() => {});
    }
  });
});
