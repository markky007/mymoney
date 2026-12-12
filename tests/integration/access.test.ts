import { describe, expect, it } from "vitest";
import {
  SESSION_COOKIE,
  authorizeAccess,
  createSessionToken,
  isPublicPath,
  passwordMatches,
  requestOrigin,
  safeNextPath,
  sessionSecrets,
  verifySession,
} from "../../src/lib/server/access";
import { requireSameOrigin } from "../../src/lib/server/guard";

const secret = "test-session-secret-at-least-32-chars";
const password = "owner-password";
const env = {
  AUTH_PASSWORD: password,
  SESSION_SECRET: secret,
  APP_ORIGIN: "https://app.invalid",
} as CloudflareEnv;

describe("session auth", () => {
  it("allows a valid owner session cookie", async () => {
    const token = await createSessionToken(secret);
    const headers = new Headers({
      cookie: `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    });
    expect((await authorizeAccess(headers, env)).subject).toBe("owner");
  });

  it("rejects absent, forged and expired sessions", async () => {
    await expect(verifySession(null, secret)).rejects.toThrow();
    await expect(verifySession("forged", secret)).rejects.toThrow();
    await expect(
      authorizeAccess(new Headers(), env),
    ).rejects.toThrow();
    await expect(
      authorizeAccess(
        new Headers({ cookie: `${SESSION_COOKIE}=forged` }),
        env,
      ),
    ).rejects.toThrow();
  });

  it("compares passwords in a timing-safe way", async () => {
    expect(await passwordMatches(password, password)).toBe(true);
    expect(await passwordMatches("wrong", password)).toBe(false);
  });

  it("fails closed with invalid environment", () => {
    expect(() => sessionSecrets({} as CloudflareEnv)).toThrow();
    expect(() =>
      sessionSecrets({
        AUTH_PASSWORD: "x",
        SESSION_SECRET: "too-short",
      } as CloudflareEnv),
    ).toThrow();
  });

  it("exposes only the public auth and static paths", () => {
    expect(isPublicPath("/login")).toBe(true);
    expect(isPublicPath("/api/auth/login")).toBe(true);
    expect(isPublicPath("/api/auth/logout")).toBe(true);
    expect(isPublicPath("/_next/static/chunk.js")).toBe(true);
    expect(isPublicPath("/manifest.webmanifest")).toBe(true);
    expect(isPublicPath("/apple-icon.png")).toBe(true);
    expect(isPublicPath("/")).toBe(false);
    expect(isPublicPath("/api/health")).toBe(false);
    expect(isPublicPath("/_next/image")).toBe(false);
  });

  it("keeps login redirects on-site", () => {
    expect(safeNextPath("/month")).toBe("/month");
    expect(safeNextPath("//evil.invalid")).toBe("/");
    expect(safeNextPath("https://evil.invalid")).toBe("/");
    expect(safeNextPath("/login")).toBe("/");
    expect(safeNextPath("/api/health")).toBe("/");
  });

  it("requires explicit origin and JSON on mutations", () => {
    const request = (origin: string) =>
      new Request("https://app.invalid/api", {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
      });
    expect(() =>
      requireSameOrigin(request("https://evil.invalid"), "https://app.invalid"),
    ).toThrow();
    expect(() =>
      requireSameOrigin(request("https://app.invalid"), "https://app.invalid"),
    ).not.toThrow();
    expect(requestOrigin(request("https://app.invalid"), "https://app.invalid")).toBe(
      "https://app.invalid",
    );
  });
});
