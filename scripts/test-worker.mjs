import assert from "node:assert/strict";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { exportJWK, generateKeyPair, SignJWT } from "jose";

const { publicKey, privateKey } = await generateKeyPair("RS256");
const jwks = { keys: [{ ...await exportJWK(publicKey), kid: "synthetic", alg: "RS256" }] };
const issuer = "https://test.cloudflareaccess.com";
const email = "owner@example.invalid";
const runtime = new Miniflare(convertV4MiniflareOptions({
  modules: true,
  scriptPath: ".wrangler/bundle/index.js",
  compatibilityDate: "2026-11-30",
  compatibilityFlags: ["nodejs_compat"],
  d1Databases: ["DB"],
  bindings: { ACCESS_TEAM_DOMAIN: issuer, ACCESS_AUDIENCE: "test-aud", ACCESS_ALLOWED_EMAIL: email, APP_ORIGIN: "https://app.invalid" },
  serviceBindings: { ASSETS: () => new Response("Not found", { status: 404 }) },
  outboundService: (request) => {
    assert.equal(request.url, `${issuer}/cdn-cgi/access/certs`);
    return Response.json(jwks);
  },
}));

async function sign(overrides = {}) {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ iss: issuer, aud: "test-aud", sub: "synthetic-owner", email, iat: now, exp: now + 300, ...overrides })
    .setProtectedHeader({ alg: "RS256", kid: "synthetic" }).sign(privateKey);
}
const fetch = (path, token, host = "app.invalid") => runtime.dispatchFetch(`https://${host}${path}`,
  { headers: token ? { "Cf-Access-Jwt-Assertion": token } : {} });
let checks = 0;
try {
  for (const host of ["app.invalid", "alternate.workers.dev"]) {
    for (const path of ["/", "/api/health", "/exports/backup.json", "/_next/static/test.js", "/_next/image?url=%2Fprivate.png&w=64&q=75"]) {
      const response = await fetch(path, null, host);
      assert.equal(response.status, 401, `${host}${path}`); checks++;
    }
  }
  for (const token of ["forged", await sign({ exp: 1 }), await sign({ aud: "wrong" }),
    await sign({ iss: "https://wrong.cloudflareaccess.com" }), await sign({ email: "other@example.invalid" })]) {
    assert.equal((await fetch("/api/health", token)).status, 401); checks++;
  }
  const valid = await sign();
  const health = await fetch("/api/health", valid);
  assert.equal(health.status, 200, await health.clone().text());
  assert.deepEqual(await health.json(), { ok: true, data: { database: "ready" } }); checks++;
  const home = await fetch("/", valid);
  assert.equal(home.status, 200, await home.clone().text());
  assert.match(await home.text(), /MyMoney/);
  assert.equal(home.headers.get("cache-control"), "private, no-store"); checks++;
  console.log(`PASS: ${checks} compiled Worker checks (JWT/JWKS, page, D1, download, image, static, alternate hostname)`);
} finally {
  await runtime.dispose();
}
