import { NextResponse } from "next/server";
import { isIP } from "net";
import { setSession } from "@/lib/auth/session";
import {
  verifyPassword,
  isLoginRateLimited,
  recordFailedLoginAttempt,
  clearLoginAttempts,
} from "@/lib/utils/auth";

function normalizeValidIp(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let candidate = raw.trim();
  if (!candidate) return null;

  // Strip IPv4-mapped IPv6 prefix
  if (candidate.startsWith("::ffff:")) {
    candidate = candidate.slice(7);
  }

  return isIP(candidate) !== 0 ? candidate : null;
}

function getClientIdentifier(request: Request): string {
  // Prefer platform-overwritten single-IP headers over client-appendable headers
  const platformHeaders = [
    request.headers.get("x-vercel-forwarded-for")?.split(",").pop(),
    request.headers.get("x-real-ip"),
    request.headers.get("cf-connecting-ip"),
    request.headers.get("x-vercel-ip"),
  ];

  for (const headerValue of platformHeaders) {
    const ip = normalizeValidIp(headerValue);
    if (ip) return ip;
  }

  // For x-forwarded-for, prefer the rightmost valid IP (appended by the trusted edge proxy)
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const parts = forwardedFor.split(",");
    for (let i = parts.length - 1; i >= 0; i--) {
      const ip = normalizeValidIp(parts[i]);
      if (ip) return ip;
    }
  }

  return "unknown";
}

export async function POST(request: Request) {
  try {
    const identifier = getClientIdentifier(request);

    if (await isLoginRateLimited(identifier)) {
      return NextResponse.json(
        { error: "Too many login attempts. Please try again later." },
        { status: 429 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const password =
      body && typeof body === "object" ? (body as { password?: unknown }).password : undefined;

    if (typeof password !== "string" || password.length === 0 || password.length > 512) {
      return NextResponse.json({ error: "Password is required." }, { status: 400 });
    }

    if (!verifyPassword(password)) {
      await recordFailedLoginAttempt(identifier);
      return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
    }

    // Correct password, clear attempts and set session
    await clearLoginAttempts(identifier);
    await setSession({ admin: true });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Login API error:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
