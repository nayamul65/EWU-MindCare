import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { forgotPasswordSchema } from "@/lib/validation";
import { hashToken } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Valid email is required" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true, email: true, role: true, isActive: true },
    });

    if (user && user.isActive) {
      const rawToken = crypto.randomBytes(24).toString("hex");
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 1000 * 60 * 30);

      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });

      await logActivity({
        actorId: user.id,
        actorRole: user.role,
        action: "PASSWORD_RESET_REQUESTED",
        entityType: "User",
        entityId: user.id,
      });

      if (process.env.NODE_ENV !== "production") {
        console.info(
          `[EWU MindCare Dev] Password reset link for ${user.email}: /reset-password?token=${rawToken}`
        );
      }
    }

    // Never confirm or deny account existence in response
    return NextResponse.json({
      message:
        "If an active account matches that email, password recovery instructions have been issued.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json(
      { error: "Unable to process password recovery request." },
      { status: 500 }
    );
  }
}
