import { expect, test } from "@playwright/test";

test("unauthenticated requests fail closed with login redirect or 401", async ({
  request,
}) => {
  const home = await request.get("/", {
    headers: { "x-test-session": "off" },
    maxRedirects: 0,
  });
  expect(home.status()).toBe(302);
  expect(home.headers()["location"]).toMatch(/^\/login\?next=/);

  for (const path of [
    "/api/health",
    "/exports/backup.json",
    "/_next/image?url=%2Fprivate.png&w=64&q=75",
  ]) {
    const response = await request.get(path, {
      headers: { "x-test-session": "off" },
    });
    expect(response.status()).toBe(401);
    expect((await response.json()).error.code).toBe("UNAUTHORIZED");
  }

  const login = await request.get("/login", {
    headers: { "x-test-session": "off" },
  });
  expect(login.status()).toBe(200);
  expect(await login.text()).toContain("รหัสผ่าน");
});
