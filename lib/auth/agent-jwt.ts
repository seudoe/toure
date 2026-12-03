import { SignJWT, jwtVerify } from "jose";
import type { NextRequest } from "next/server";

/** Separate, narrow-purpose signing key from the browser session cookie
 * (AUTH_SECRET) - this token crosses a network boundary into a different
 * process (the Python agent service) and gets echoed back to call into
 * our own /api/agent/* routes, so it's kept short-lived (60s, one chat
 * turn's worth) and scoped with an audience claim rather than reusing the
 * 30-day session token. */
const AGENT_TOKEN_TTL_SECONDS = 60;
const AUDIENCE = "agent-service";

function agentSecretKey() {
  const secret = process.env.AGENT_SERVICE_SECRET;
  if (!secret) throw new Error("Missing AGENT_SERVICE_SECRET environment variable");
  return new TextEncoder().encode(secret);
}

/** Resolves the base URL agent-service should call back into for /api/agent/*
 * and /api/places/*. Prefers NEXT_INTERNAL_BASE_URL when explicitly set,
 * then Vercel's deployment URL, then the incoming request origin. */
export function resolveAgentCallbackUrl(req?: NextRequest): string {
  const explicit = process.env.NEXT_INTERNAL_BASE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    const withScheme = /^https?:\/\//i.test(vercelUrl) ? vercelUrl : `https://${vercelUrl}`;
    return withScheme.replace(/\/+$/, "");
  }

  const origin = req?.nextUrl?.origin;
  if (origin && origin !== "null") return origin.replace(/\/+$/, "");

  return "http://localhost:3000";
}

export async function mintAgentServiceToken(userId: string, callbackBaseUrl?: string): Promise<string> {
  const claims: Record<string, string> = { sub: userId };
  if (callbackBaseUrl) claims.cb = callbackBaseUrl.replace(/\/+$/, "");
  return new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256" })
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${AGENT_TOKEN_TTL_SECONDS}s`)
    .sign(agentSecretKey());
}

export async function verifyAgentServiceToken(token: string): Promise<{ sub: string } | null> {
  try {
    const { payload } = await jwtVerify(token, agentSecretKey(), { audience: AUDIENCE });
    if (typeof payload.sub !== "string") return null;
    return { sub: payload.sub };
  } catch {
    return null;
  }
}
