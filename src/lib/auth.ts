import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { ANON_COOKIE_NAME, SESSION_COOKIE_NAME, type UserRole } from "@/lib/constants";

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const ANON_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be configured in production.");
  }
  return "ewu-mindcare-dev-fallback-secret-key";
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
    },
  });

  return { token, expiresAt };
}

export async function setSessionCookie(token: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (existing) {
    await prisma.session
      .deleteMany({ where: { tokenHash: hashToken(existing) } })
      .catch(() => {});
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  studentProfile: {
    id: string;
    studentIdNumber: string;
    department: string | null;
    semester: string | null;
    phone: string | null;
    emergencyContactName: string | null;
    emergencyContactRelation: string | null;
    preferredLanguage: string;
    emailNotifications: boolean;
  } | null;
  counselorProfile: {
    id: string;
    title: string;
    specialization: string;
    bio: string;
    qualifications: string | null;
    languages: string;
    yearsExperience: number;
    avatarUrl: string | null;
    officeLocation: string | null;
    isAcceptingNew: boolean;
  } | null;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    include: {
      user: {
        include: {
          studentProfile: true,
          counselorProfile: true,
        },
      },
    },
  });

  if (!session || session.expiresAt < new Date() || !session.user.isActive) {
    if (session && session.expiresAt < new Date()) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    }
    return null;
  }

  return {
    id: session.user.id,
    email: session.user.email,
    fullName: session.user.fullName,
    role: session.user.role as UserRole,
    isActive: session.user.isActive,
    studentProfile: session.user.studentProfile,
    counselorProfile: session.user.counselorProfile,
  };
}

export async function requireApiUser(allowedRoles?: UserRole[]): Promise<AuthUser | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  if (allowedRoles && !allowedRoles.includes(user.role)) return null;
  return user;
}

export function generateAnonymousCaseCredentials(): { caseCode: string; passcode: string } {
  const part1 = crypto.randomBytes(2).toString("hex").toUpperCase();
  const part2 = crypto.randomBytes(2).toString("hex").toUpperCase();
  const passcode = crypto.randomBytes(9).toString("base64url");
  return {
    caseCode: `ANON-${part1}-${part2}`,
    passcode,
  };
}

export function signAnonymousSession(requestId: string, caseCode: string): string {
  const exp = Date.now() + ANON_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ requestId, caseCode, exp })).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyAnonymousSession(
  token: string
): { requestId: string; caseCode: string } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");

  if (sig.length !== expectedSig.length) return null;
  const valid = crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig));
  if (!valid) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed.requestId || !parsed.caseCode || typeof parsed.exp !== "number") return null;
    if (Date.now() > parsed.exp) return null;
    return { requestId: parsed.requestId, caseCode: parsed.caseCode };
  } catch {
    return null;
  }
}

export async function setAnonymousCookie(requestId: string, caseCode: string): Promise<void> {
  const cookieStore = await cookies();
  const token = signAnonymousSession(requestId, caseCode);
  cookieStore.set(ANON_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(Date.now() + ANON_TTL_MS),
  });
}

export async function getAnonymousSession(): Promise<{ requestId: string; caseCode: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ANON_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAnonymousSession(token);
}
