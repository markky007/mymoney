import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "mymoney_session";
export const SESSION_MAX_AGE = 180 * 24 * 60 * 60;

export interface SessionSecrets {
  password: string;
  secret: string;
}

export function sessionSecrets(
  env: Pick<CloudflareEnv, "AUTH_PASSWORD" | "SESSION_SECRET">,
): SessionSecrets {
  const password = env.AUTH_PASSWORD;
  const secret = env.SESSION_SECRET;
  if (!password || !secret || secret.length < 32) {
    throw new Error("Auth configuration is missing or invalid");
  }
  return { password, secret };
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array) {
  if (a.byteLength !== b.byteLength) return false;
  let out = 0;
  for (let i = 0; i < a.byteLength; i++) out |= a[i]! ^ b[i]!;
  return out === 0;
}

async function sha256(value: string) {
  return new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
  );
}

export async function passwordMatches(password: string, expected: string) {
  const [left, right] = await Promise.all([
    sha256(password),
    sha256(expected),
  ]);
  return timingSafeEqual(left, right);
}

export function readCookie(headers: Headers, name: string) {
  const raw = headers.get("cookie");
  if (!raw) return null;
  for (const part of raw.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("=") || "") || null;
  }
  return null;
}

export async function createSessionToken(secret: string) {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("owner")
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(new TextEncoder().encode(secret));
}

export async function verifySession(token: string | null, secret: string) {
  if (!token) throw new Error("Unauthorized");
  const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
    algorithms: ["HS256"],
    requiredClaims: ["exp", "iat", "sub"],
  });
  if (payload.sub !== "owner") throw new Error("Unauthorized");
  return { subject: payload.sub };
}

export async function authorizeAccess(headers: Headers, env: CloudflareEnv) {
  const { secret } = sessionSecrets(env);
  return verifySession(readCookie(headers, SESSION_COOKIE), secret);
}

export function isPublicPath(pathname: string) {
  return (
    pathname === "/login" ||
    pathname === "/api/auth/login" ||
    pathname === "/api/auth/logout" ||
    // Home Screen install assets: static, contain no account data, fetched without a session.
    pathname === "/manifest.webmanifest" ||
    pathname === "/icon.png" ||
    pathname === "/apple-icon.png" ||
    pathname.startsWith("/_next/static/")
  );
}

export function requestOrigin(_request: Request, configuredOrigin?: string) {
  return configuredOrigin;
}

function cookieSecure(appOrigin?: string) {
  return !appOrigin || appOrigin.startsWith("https:");
}

export function sessionCookieHeader(token: string, appOrigin?: string) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_MAX_AGE}`,
  ];
  if (cookieSecure(appOrigin)) parts.push("Secure");
  return parts.join("; ");
}

export function clearSessionCookieHeader(appOrigin?: string) {
  const parts = [
    `${SESSION_COOKIE}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (cookieSecure(appOrigin)) parts.push("Secure");
  return parts.join("; ");
}

export function safeNextPath(value: string | null | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  if (value.startsWith("/login") || value.startsWith("/api/")) return "/";
  return value;
}

function isAppDocumentPath(pathname: string) {
  if (pathname.startsWith("/api/") || pathname.startsWith("/_next/"))
    return false;
  if (/\.[a-zA-Z0-9]+$/.test(pathname)) return false;
  return true;
}

export function unauthorizedResponse(request: Request) {
  const url = new URL(request.url);
  const headers = { "Cache-Control": "private, no-store" };
  if (
    (request.method === "GET" || request.method === "HEAD") &&
    isAppDocumentPath(url.pathname)
  ) {
    const next = encodeURIComponent(url.pathname + url.search);
    return new Response(null, {
      status: 302,
      headers: {
        ...headers,
        Location: `/login?next=${next}`,
      },
    });
  }
  return Response.json(
    {
      ok: false,
      error: { code: "UNAUTHORIZED", message: "กรุณาเข้าสู่ระบบ" },
    },
    { status: 401, headers },
  );
}
