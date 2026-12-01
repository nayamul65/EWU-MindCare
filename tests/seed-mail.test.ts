import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { prisma } from "@/lib/prisma";
import { assertDemoSeedAllowed, resolveSeedAdminPassword } from "@/lib/seed-guard";
import {
  sendMail,
  sendPasswordResetEmail,
  setMailTransportFactoryForTest,
} from "@/lib/mail";
import { createNotification } from "@/lib/activity";

describe("Phase 5 — Seed Production Guard & SMTP Mail Transport", () => {
  beforeEach(() => {
    setMailTransportFactoryForTest(null);
  });

  afterEach(() => {
    setMailTransportFactoryForTest(null);
    vi.restoreAllMocks();
  });

  it("blocks demo seed in production unless ALLOW_DEMO_SEED=true and requires SEED_ADMIN_PASSWORD in production", () => {
    expect(() =>
      assertDemoSeedAllowed({ NODE_ENV: "production" } as NodeJS.ProcessEnv)
    ).toThrow(/Refusing to run demo seed/);

    expect(() =>
      assertDemoSeedAllowed({
        NODE_ENV: "production",
        ALLOW_DEMO_SEED: "true",
      } as NodeJS.ProcessEnv)
    ).not.toThrow();

    expect(() =>
      resolveSeedAdminPassword({ NODE_ENV: "production" } as NodeJS.ProcessEnv)
    ).toThrow(/SEED_ADMIN_PASSWORD/);

    expect(
      resolveSeedAdminPassword({
        NODE_ENV: "production",
        SEED_ADMIN_PASSWORD: "ProdStrongPassword#99",
      } as NodeJS.ProcessEnv)
    ).toBe("ProdStrongPassword#99");
  });

  it("handles unconfigured SMTP safely in dev and production, and handles transport failures without throwing", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    // Unconfigured in dev -> logs to console, does not throw
    const devRes = await sendMail(
      {
        to: "student@std.ewu.edu.bd",
        subject: "Test Dev",
        text: "Hello",
        devLogContext: "[Dev] Reset link /reset-password?token=abc",
      },
      { NODE_ENV: "development" } as NodeJS.ProcessEnv
    );
    expect(devRes).toEqual({ sent: false, reason: "not_configured_dev" });
    expect(infoSpy).toHaveBeenCalled();

    // Unconfigured in production -> logs server error, fails safely
    const prodRes = await sendMail(
      { to: "student@std.ewu.edu.bd", subject: "Test Prod", text: "Hello" },
      { NODE_ENV: "production" } as NodeJS.ProcessEnv
    );
    expect(prodRes).toEqual({ sent: false, reason: "not_configured_prod" });
    expect(errSpy).toHaveBeenCalled();

    // Configured + transport throws -> returns send_failed, never throws
    setMailTransportFactoryForTest(() => ({
      sendMail: async () => {
        throw new Error("SMTP connection refused");
      },
    }));
    const failRes = await sendMail(
      { to: "student@std.ewu.edu.bd", subject: "Fail Test", text: "Hello" },
      {
        NODE_ENV: "production",
        SMTP_HOST: "smtp.example.com",
        MAIL_FROM: "noreply@example.com",
      } as NodeJS.ProcessEnv
    );
    expect(failRes).toEqual({ sent: false, reason: "send_failed" });
  });

  it("sends plain password reset emails with no sensitive data via mocked transport", async () => {
    const sentMessages: Array<{ from: string; to: string; subject: string; text: string }> = [];
    setMailTransportFactoryForTest(() => ({
      sendMail: async (msg) => {
        sentMessages.push(msg);
      },
    }));

    const res = await sendPasswordResetEmail(
      "ayesha.student@std.ewu.edu.bd",
      "/reset-password?token=tok123",
      {
        NODE_ENV: "production",
        SMTP_HOST: "smtp.example.com",
        MAIL_FROM: "EWU MindCare <no-reply@ewu-mindcare.example>",
        APP_URL: "https://mindcare.ewu.edu.bd",
      } as NodeJS.ProcessEnv
    );

    expect(res).toEqual({ sent: true });
    expect(sentMessages).toHaveLength(1);
    expect(sentMessages[0].to).toBe("ayesha.student@std.ewu.edu.bd");
    expect(sentMessages[0].text).toContain("https://mindcare.ewu.edu.bd/reset-password?token=tok123");
    expect(sentMessages[0].text).not.toContain("passwordHash");
    expect(sentMessages[0].text).not.toContain("anonymous");
  });

  it("respects StudentProfile.emailNotifications opt-out and never emails for REQUEST notifications", async () => {
    const sentMessages: Array<{ to: string; subject: string; text: string }> = [];
    setMailTransportFactoryForTest(() => ({
      sendMail: async (msg) => {
        sentMessages.push(msg);
      },
    }));

    // Configure env for sendAppointmentNotificationEmail inside createNotification
    const prevHost = process.env.SMTP_HOST;
    const prevFrom = process.env.MAIL_FROM;
    process.env.SMTP_HOST = "smtp.example.com";
    process.env.MAIL_FROM = "EWU MindCare <no-reply@ewu-mindcare.example>";

    const ayesha = await prisma.user.findUnique({
      where: { email: "ayesha.student@std.ewu.edu.bd" },
      include: { studentProfile: true },
    });
    expect(ayesha?.studentProfile).not.toBeNull();
    const originalPref = ayesha!.studentProfile!.emailNotifications;
    const createdNotifIds: string[] = [];

    try {
      // 1. Opt-out -> no email sent
      await prisma.studentProfile.update({
        where: { id: ayesha!.studentProfile!.id },
        data: { emailNotifications: false },
      });
      await createNotification({
        userId: ayesha!.id,
        title: "Appointment Confirmed",
        message: "Your session is confirmed.",
        type: "APPOINTMENT",
        link: "/student/appointments",
      });
      expect(sentMessages).toHaveLength(0);

      // 2. Opt-in -> plain appointment email sent
      await prisma.studentProfile.update({
        where: { id: ayesha!.studentProfile!.id },
        data: { emailNotifications: true },
      });
      await createNotification({
        userId: ayesha!.id,
        title: "Appointment Confirmed",
        message: "Confidential reason should never be emailed.",
        type: "APPOINTMENT",
        link: "/student/appointments",
      });
      expect(sentMessages).toHaveLength(1);
      expect(sentMessages[0].text).not.toContain("Confidential reason");

      // 3. REQUEST type -> never sends email
      await createNotification({
        userId: ayesha!.id,
        title: "New Anonymous Support Request",
        message: "Anonymous case ANON-1234",
        type: "REQUEST",
      });
      expect(sentMessages).toHaveLength(1);
    } finally {
      if (prevHost === undefined) delete process.env.SMTP_HOST;
      else process.env.SMTP_HOST = prevHost;
      if (prevFrom === undefined) delete process.env.MAIL_FROM;
      else process.env.MAIL_FROM = prevFrom;

      await prisma.studentProfile.update({
        where: { id: ayesha!.studentProfile!.id },
        data: { emailNotifications: originalPref },
      });
      const recent = await prisma.notification.findMany({
        where: { userId: ayesha!.id, title: { in: ["Appointment Confirmed", "New Anonymous Support Request"] } },
        orderBy: { createdAt: "desc" },
        take: 3,
      });
      createdNotifIds.push(...recent.map((r) => r.id));
      await prisma.notification.deleteMany({ where: { id: { in: createdNotifIds } } });
    }
  });
});
