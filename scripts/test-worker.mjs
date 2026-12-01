import { testPhase3 } from "./test-phase3.mjs";
import assert from "node:assert/strict";
import { testPhase2 } from "./test-phase2.mjs";
import { testPhase1 } from "./test-phase1.mjs";
import { readFile, readdir } from "node:fs/promises";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { exportJWK, generateKeyPair, SignJWT } from "jose";

const { publicKey, privateKey } = await generateKeyPair("RS256");
const jwks = {
  keys: [{ ...(await exportJWK(publicKey)), kid: "synthetic", alg: "RS256" }],
};
const issuer = "https://test.cloudflareaccess.com";
const email = "owner@example.invalid";
const runtime = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    scriptPath: ".wrangler/bundle/index.js",
    compatibilityDate: "2026-11-30",
    compatibilityFlags: ["nodejs_compat"],
    d1Databases: ["DB"],
    bindings: {
      ACCESS_TEAM_DOMAIN: issuer,
      ACCESS_AUDIENCE: "test-aud",
      ACCESS_ALLOWED_EMAIL: email,
      APP_ORIGIN: "https://app.invalid",
    },
    serviceBindings: {
      ASSETS: () => new Response("Not found", { status: 404 }),
    },
    outboundService: (request) => {
      assert.equal(request.url, `${issuer}/cdn-cgi/access/certs`);
      return Response.json(jwks);
    },
  }),
);

async function sign(overrides = {}) {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({
    iss: issuer,
    aud: "test-aud",
    sub: "synthetic-owner",
    email,
    iat: now,
    exp: now + 300,
    ...overrides,
  })
    .setProtectedHeader({ alg: "RS256", kid: "synthetic" })
    .sign(privateKey);
}
const fetch = (path, token, host = "app.invalid") =>
  runtime.dispatchFetch(`https://${host}${path}`, {
    headers: token ? { "Cf-Access-Jwt-Assertion": token } : {},
  });
let checks = 0;
try {
  for (const host of ["app.invalid", "alternate.workers.dev"]) {
    for (const path of [
      "/",
      "/api/health",
      "/exports/backup.json",
      "/_next/static/test.js",
      "/_next/image?url=%2Fprivate.png&w=64&q=75",
    ]) {
      const response = await fetch(path, null, host);
      assert.equal(response.status, 401, `${host}${path}`);
      checks++;
    }
  }
  for (const token of [
    "forged",
    await sign({ exp: 1 }),
    await sign({ aud: "wrong" }),
    await sign({ iss: "https://wrong.cloudflareaccess.com" }),
    await sign({ email: "other@example.invalid" }),
  ]) {
    assert.equal((await fetch("/api/health", token)).status, 401);
    checks++;
  }
  const valid = await sign();
  const health = await fetch("/api/health", valid);
  assert.equal(health.status, 200, await health.clone().text());
  assert.deepEqual(await health.json(), {
    ok: true,
    data: { database: "ready" },
  });
  checks++;
  const home = await fetch("/", valid);
  assert.equal(home.status, 200, await home.clone().text());
  assert.match(await home.text(), /MyMoney/);
  assert.equal(home.headers.get("cache-control"), "private, no-store");
  checks++;
  const db = await runtime.getD1Database("DB");
  for (const file of (await readdir("drizzle"))
    .filter((file) => file.endsWith(".sql"))
    .sort()) {
    for (const statement of (await readFile(`drizzle/${file}`, "utf8")).split(
      "--> statement-breakpoint",
    )) {
      if (statement.trim()) await db.prepare(statement).run();
    }
  }
  const settingsRequest = (options = {}) =>
    runtime.dispatchFetch("https://app.invalid/api/settings", {
      method: options.method ?? "PUT",
      headers: {
        "Cf-Access-Jwt-Assertion": valid,
        Origin: "https://app.invalid",
        "Content-Type": "application/json",
        "Idempotency-Key": options.key ?? "settings-fixture-0001",
        ...options.headers,
      },
      ...(options.method === "GET"
        ? {}
        : {
            body:
              options.raw ??
              JSON.stringify(options.body ?? { defaultSalarySatang: 0 }),
          }),
    });
  const expectSettings = async (options, status, code) => {
    const response = await settingsRequest(options);
    const result = await response.json();
    assert.equal(response.status, status, JSON.stringify(result));
    assert.match(response.headers.get("cache-control"), /no-store/);
    if (code) assert.equal(result.error.code, code);
    checks++;
    return result;
  };
  assert.deepEqual((await expectSettings({ method: "GET" }, 200)).data, {
    defaultSalarySatang: 0,
    currency: "THB",
    timezone: "Asia/Bangkok",
  });
  assert.equal(
    (await db.prepare("SELECT COUNT(*) AS n FROM settings").first()).n,
    0,
  );
  for (const method of ["GET", "PUT"]) {
    await expectSettings(
      { method, headers: { "Cf-Access-Jwt-Assertion": "" } },
      401,
      "UNAUTHORIZED",
    );
    await expectSettings(
      { method, headers: { "Cf-Access-Jwt-Assertion": "forged" } },
      401,
      "UNAUTHORIZED",
    );
  }
  await expectSettings(
    { headers: { Origin: "https://evil.invalid" } },
    403,
    "FORBIDDEN",
  );
  await expectSettings({ headers: { Origin: "" } }, 403, "FORBIDDEN");
  await expectSettings(
    { headers: { "Content-Type": "text/plain" } },
    403,
    "FORBIDDEN",
  );
  await expectSettings({ key: "short" }, 400, "VALIDATION");
  await expectSettings(
    { headers: { "Idempotency-Key": "" } },
    400,
    "VALIDATION",
  );
  await expectSettings({ raw: "{" }, 400, "VALIDATION");
  for (const body of [
    null,
    [],
    {},
    { defaultSalarySatang: "100" },
    { defaultSalarySatang: -1 },
    { defaultSalarySatang: 1.1 },
    { defaultSalarySatang: 10_000_000_000 },
    { defaultSalarySatang: 0, currency: "USD" },
    { defaultSalarySatang: 0, timezone: "UTC" },
  ]) {
    // Explicit raw JSON allows null instead of the default test payload.
    await expectSettings({ raw: JSON.stringify(body) }, 400, "VALIDATION");
  }
  assert.equal(
    (await db.prepare("SELECT COUNT(*) AS n FROM mutation_receipts").first()).n,
    0,
  );
  checks++;
  const zero = await expectSettings({}, 200);
  assert.equal(zero.data.defaultSalarySatang, 0);
  const repeated = await expectSettings({}, 200);
  assert.deepEqual(repeated, zero);
  await expectSettings({ body: { defaultSalarySatang: 1 } }, 409, "CONFLICT");
  await db.prepare("INSERT INTO months VALUES ('2026-11', 'synthetic')").run();
  await db
    .prepare(
      "INSERT INTO categories(id,name,kind) VALUES ('fixture','หมวดสมมติ','expense')",
    )
    .run();
  await db
    .prepare("INSERT INTO budgets VALUES ('fixture','2026-11','fixture',123)")
    .run();
  await db
    .prepare(
      "INSERT INTO transactions(id,type,income_kind,amount_satang,occurred_on,month) VALUES ('salary','income','salary',0,'2026-11-01','2026-11')",
    )
    .run();
  const before = await db.prepare("SELECT * FROM transactions").all();
  const beforeBudgets = await db.prepare("SELECT * FROM budgets").all();
  const maxBody = { defaultSalarySatang: 9_999_999_999 };
  const concurrent = await Promise.all([
    settingsRequest({ key: "settings-concurrent-001", body: maxBody }),
    settingsRequest({ key: "settings-concurrent-001", body: maxBody }),
  ]);
  assert.deepEqual(await concurrent[0].json(), await concurrent[1].json());
  assert.equal(concurrent[0].status, 200);
  assert.equal(concurrent[1].status, 200);
  checks++;
  assert.equal(
    (await expectSettings({ method: "GET" }, 200)).data.defaultSalarySatang,
    maxBody.defaultSalarySatang,
  );
  assert.deepEqual(
    (await db.prepare("SELECT * FROM transactions").all()).results,
    before.results,
  );
  assert.deepEqual(
    (await db.prepare("SELECT * FROM budgets").all()).results,
    beforeBudgets.results,
  );
  checks++;
  // Replaying an older success must not overwrite a newer setting.
  assert.deepEqual(await expectSettings({}, 200), zero);
  assert.equal(
    (await expectSettings({ method: "GET" }, 200)).data.defaultSalarySatang,
    maxBody.defaultSalarySatang,
  );
  assert.equal(
    (await db.prepare("SELECT COUNT(*) AS n FROM settings").first()).n,
    1,
  );
  checks++;
  await db
    .prepare(
      "CREATE TRIGGER fixture_fail BEFORE UPDATE ON settings BEGIN SELECT RAISE(ABORT, 'synthetic failure'); END",
    )
    .run();
  const failedKey = "settings-failure-0001";
  const failed = await expectSettings({ key: failedKey }, 500, "INTERNAL");
  assert.doesNotMatch(
    JSON.stringify(failed),
    /SQL|trigger|synthetic failure|stack/i,
  );
  assert.equal(
    await db
      .prepare("SELECT * FROM mutation_receipts WHERE key = ?")
      .bind(failedKey)
      .first(),
    null,
  );
  assert.equal(
    (await expectSettings({ method: "GET" }, 200)).data.defaultSalarySatang,
    maxBody.defaultSalarySatang,
  );
  await db.prepare("DROP TRIGGER fixture_fail").run();
  await expectSettings({ key: failedKey }, 200);
  assert.equal(
    (await expectSettings({ method: "GET" }, 200)).data.defaultSalarySatang,
    0,
  );
  console.log(
    `PASS: ${checks} compiled Worker checks (JWT/JWKS, page, D1, protected settings, validation, replay, rollback, unchanged monthly history)`,
  );
  await testPhase1(runtime, valid);
  await testPhase2(runtime, valid);
  await testPhase3(runtime, valid);
} finally {
  await runtime.dispose();
}
