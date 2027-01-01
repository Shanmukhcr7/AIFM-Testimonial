import crypto from "crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

export const STUDENT_COOKIE_NAME = "aifm_student_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface StudentSessionData {
  submissionId: string;
  studentName?: string;
  countryCode?: string;
  whatsappNumber?: string;
  consentAccepted?: boolean;
  promotionalConsent?: boolean;
  exp: number;
}

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && !secret.includes("replace_with")) {
    return secret;
  }
  return "aifm-default-session-secret-configure-in-env";
}

export function signJsonToken(data: unknown): string {
  const encoded = Buffer.from(JSON.stringify(data), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("hex");
  return `${encoded}.${sig}`;
}

export function verifyJsonToken<T>(token: string | null | undefined): T | null {
  if (!token) return null;
  const dotIdx = token.lastIndexOf(".");
  if (dotIdx <= 0) return null;

  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("hex");

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function createStudentSessionToken(
  submissionId: string,
  info?: Omit<StudentSessionData, "submissionId" | "exp">
): string {
  const data: StudentSessionData = {
    submissionId,
    ...info,
    exp: Date.now() + SESSION_TTL_MS,
  };
  return signJsonToken(data);
}

export function verifyStudentSessionToken(
  token: string | undefined | null
): StudentSessionData | null {
  if (!token) return null;
  const data = verifyJsonToken<StudentSessionData>(token);
  if (!data || !data.submissionId || !data.exp || Date.now() > data.exp) {
    return null;
  }
  return data;
}

export async function getAuthenticatedStudentSession(
  req?: NextRequest
): Promise<StudentSessionData | null> {
  const headerToken = req?.headers.get("x-aifm-session");
  if (headerToken) {
    const verified = verifyStudentSessionToken(headerToken);
    if (verified) return verified;
  }

  const cookieToken = req?.cookies.get(STUDENT_COOKIE_NAME)?.value;
  if (cookieToken) {
    return verifyStudentSessionToken(cookieToken);
  }

  const cookieStore = await cookies();
  return verifyStudentSessionToken(cookieStore.get(STUDENT_COOKIE_NAME)?.value);
}

// In-memory sliding window rate limiter
const rateLimitStore = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const windowStart = now - windowMs;
  const timestamps = (rateLimitStore.get(key) ?? []).filter((t) => t > windowStart);

  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateLimitStore.set(key, timestamps);
    return { allowed: false, retryAfterSeconds };
  }

  timestamps.push(now);
  rateLimitStore.set(key, timestamps);

  if (rateLimitStore.size > 5000) {
    for (const [k, v] of rateLimitStore.entries()) {
      const valid = v.filter((t) => t > windowStart);
      if (valid.length === 0) rateLimitStore.delete(k);
      else rateLimitStore.set(k, valid);
    }
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}
