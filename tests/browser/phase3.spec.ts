import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
test("Phase 3 trends, touch/keyboard, empty year, failure, snapshot refresh and responsive tables", async ({
  page,
  request,
}) => {
  await page.goto("/trends?month=2040-12&year=2040");
  await expect(
    page.getByRole("heading", { name: "มกราคม–ธันวาคม 2040" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "ยังไม่มีข้อมูลในช่วงนี้" }),
  ).toBeVisible();
  const before = (await (await request.get("/api/months/2040-01")).json()).data;
  expect(before.initialized).toBe(false);
  await page
    .getByRole("button", { name: "เงินเก็บและพอร์ต", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "เงินเก็บและพอร์ต", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("textbox", { name: "มูลค่าพอร์ต (บาท)" })
    .fill("12345.67");
  await page
    .getByRole("button", { name: "บันทึกมูลค่าพอร์ต", exact: true })
    .click();
  await expect(page.getByText("บันทึกไว้ ฿12,345.67 บาท")).toBeVisible();
  const portfolio = page.locator("section").filter({
    has: page.getByRole("heading", {
      name: "มูลค่าพอร์ตสิ้นเดือน V",
      exact: true,
    }),
  });
  await expect(
    portfolio.getByRole("cell", { name: "฿12,345.67", exact: true }),
  ).toBeVisible();
  const point = portfolio.locator('svg g[tabindex="0"]').first();
  await point.focus();
  await expect(portfolio.getByRole("status")).toContainText("฿12,345.67");
  await point.click();
  await mkdir("docs/evidence/phase-3", { recursive: true });
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `docs/evidence/phase-3/portfolio-${width}.png`,
      fullPage: true,
    });
  }
  await page.getByRole("button", { name: "ใช้จ่าย", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "ใช้จ่าย", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("combobox", { name: "ช่วงเวลา", exact: true })
    .selectOption("rolling");
  await expect(
    page.getByRole("heading", { name: /มกราคม 2040 – ธันวาคม 2040/ }),
  ).toBeVisible();
  await page.route("**/api/trends?**", (route) =>
    route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({
        ok: false,
        error: { code: "INTERNAL", message: "สมมติขัดข้อง" },
      }),
    }),
  );
  await page
    .getByRole("combobox", { name: "ช่วงเวลา", exact: true })
    .selectOption("year");
  await expect(page.locator(".notice.error")).toContainText("สมมติขัดข้อง");
  await expect(page.getByRole("table")).toHaveCount(0);
  await page.unroute("**/api/trends?**");
  await page.getByRole("button", { name: "ลองอีกครั้ง", exact: true }).click();
  await expect(page.locator(".notice.error")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "ค่าใช้จ่ายรายเดือน S", exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 900 });
  await page.screenshot({
    path: "docs/evidence/phase-3/expense-390.png",
    fullPage: true,
  });
});
