import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  SignJWT,
  type JWTVerifyGetKey,
} from "jose";
import { accessConfig, verifyAccess, authorizeAccess, requestOrigin } from "../../src/lib/server/access";
import { requireSameOrigin } from "../../src/lib/server/guard";

const config = {
  issuer: "https://test.cloudflareaccess.com",
  audience: "test-aud",
  email: "owner@example.invalid",
};
let keys: JWTVerifyGetKey;
let privateKey: CryptoKey;
beforeAll(async () => {
  const pair = await generateKeyPair("RS256");
  privateKey = pair.privateKey;
  keys = createLocalJWKSet({
    keys: [{ ...(await exportJWK(pair.publicKey)), kid: "test", alg: "RS256" }],
  });
});
async function token(overrides = {}) {
  return new SignJWT({ email: config.email, ...overrides })
    .setProtectedHeader({ alg: "RS256", kid: "test" })
    .setIssuer(config.issuer)
    .setAudience(config.audience)
    .setSubject("synthetic-owner")
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(privateKey);
}

describe("Access", () => {
  it("allows the single configured identity", async () => {
    expect((await verifyAccess(await token(), config, keys)).subject).toBe(
      "synthetic-owner",
    );
  });
  it("rejects absent, forged and foreign identity tokens", async () => {
    await expect(verifyAccess(null, config, keys)).rejects.toThrow();
    await expect(verifyAccess("forged", config, keys)).rejects.toThrow();
    await expect(
      verifyAccess(
        await token({ email: "other@example.invalid" }),
        config,
        keys,
      ),
    ).rejects.toThrow();
  });
  it("checks issuer, audience, expiry and signature", async () => {
    await expect(
      verifyAccess(
        await token(),
        { ...config, issuer: "https://other.cloudflareaccess.com" },
        keys,
      ),
    ).rejects.toThrow();
    await expect(
      verifyAccess(await token(), { ...config, audience: "wrong" }, keys),
    ).rejects.toThrow();
    const expired = await new SignJWT({ email: config.email })
      .setProtectedHeader({ alg: "RS256", kid: "test" })
      .setIssuer(config.issuer)
      .setAudience(config.audience)
      .setSubject("test")
      .setIssuedAt()
      .setExpirationTime(1)
      .sign(privateKey);
    await expect(verifyAccess(expired, config, keys)).rejects.toThrow();
    const other = await generateKeyPair("RS256");
    const forged = await new SignJWT({ email: config.email })
      .setProtectedHeader({ alg: "RS256", kid: "test" })
      .setIssuer(config.issuer)
      .setAudience(config.audience)
      .setSubject("test")
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(other.privateKey);
    await expect(verifyAccess(forged, config, keys)).rejects.toThrow();
  });
  it("fails closed with invalid environment", () => {
    expect(() => accessConfig({})).toThrow();
    expect(() =>
      accessConfig({
        ACCESS_TEAM_DOMAIN: "https://evil.invalid",
        ACCESS_AUDIENCE: "x",
        ACCESS_ALLOWED_EMAIL: "x",
      }),
    ).toThrow();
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
  });
});


describe("local development access", () => {
  afterEach(() => vi.unstubAllEnvs());
  const env = {} as CloudflareEnv;
  const localHeaders = () => new Headers({ host: "127.0.0.1:3000" });
  it("allows explicitly enabled loopback development and uses its mutation origin", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("LOCAL_DEV_AUTH", "1");
    expect((await authorizeAccess(localHeaders(), env)).subject).toBe("local-development");
    const request = new Request("http://127.0.0.1:3000/api/settings", {
      method: "PUT",
      headers: { host: "127.0.0.1:3000", origin: "http://127.0.0.1:3000", "content-type": "application/json" },
    });
    expect(() => requireSameOrigin(request, requestOrigin(request, "https://tunnel.invalid"))).not.toThrow();
    request.headers.set("origin", "https://evil.invalid");
    expect(() => requireSameOrigin(request, requestOrigin(request))).toThrow();
  });
  it("rejects disabled mode, production, public hosts and tunnel headers", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("LOCAL_DEV_AUTH", "0");
    await expect(authorizeAccess(localHeaders(), env)).rejects.toThrow();
    vi.stubEnv("LOCAL_DEV_AUTH", "1");
    vi.stubEnv("NODE_ENV", "production");
    await expect(authorizeAccess(localHeaders(), env)).rejects.toThrow();
    vi.stubEnv("NODE_ENV", "development");
    await expect(authorizeAccess(new Headers({ host: "dev.example.com" }), env)).rejects.toThrow();
    for (const name of ["forwarded", "x-forwarded-host", "cf-connecting-ip", "cf-ray", "cf-access-jwt-assertion"]) {
      const headers = localHeaders();
      headers.set(name, "external");
      await expect(authorizeAccess(headers, env)).rejects.toThrow();
    }
  });
});
