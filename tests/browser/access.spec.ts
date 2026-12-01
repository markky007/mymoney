import { expect, test } from "@playwright/test";

test("unauthenticated page and data requests fail closed", async ({
  request,
}) => {
  for (const path of [
    "/",
    "/api/health",
    "/_next/static/test.js",
    "/exports/backup.json",
    "/_next/image?url=%2Fprivate.png&w=64&q=75",
  ]) {
    const response = await request.get(path, {
      headers: { "x-test-session": "off" },
    });
    expect(response.status()).toBe(401);
    expect((await response.json()).error.code).toBe("UNAUTHORIZED");
  }
});
