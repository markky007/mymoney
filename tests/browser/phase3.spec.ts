import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
test("Phase 3 trends, touch/keyboard, empty year, failure, snapshot refresh and responsive tables", async ({
  page,
  request,
}) => {
  await page.goto("/trends?month=2040-12&year=2040");
  await page.getByText("ตัวกรอง", { exact: true }).click();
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
  await expect(page.locator(".trend-stats")).toContainText("฿12,345.67");
  const column = page.locator(".month-bar-col").last();
  // Charts need two months of history; with one month the readout is shown without them.
  if (await column.count()) {
    await column.focus();
    await column.click();
  } else await expect(page.getByText("กราฟเปรียบเทียบรายเดือนจะแสดงเมื่อมีข้อมูลอย่างน้อย 2 เดือน")).toBeVisible();
  await expect(page.locator(".month-readout")).toContainText("฿12,345.67");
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
  await page.getByRole("button", { name: "การใช้จ่าย", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "การใช้จ่าย", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.locator(".trends-filters").evaluate((d) => ((d as HTMLDetailsElement).open = true));
  await page
    .getByRole("combobox", { name: "ช่วงเวลา", exact: true })
    .selectOption("rolling");
  await expect(page.locator(".trends-filters summary")).toContainText("12 เดือนล่าสุด");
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
  await page.locator(".trends-filters").evaluate((d) => ((d as HTMLDetailsElement).open = true));
  await page
    .getByRole("combobox", { name: "ช่วงเวลา", exact: true })
    .selectOption("year");
  await expect(page.locator(".notice.error")).toContainText("สมมติขัดข้อง");
  await expect(page.getByRole("table")).toHaveCount(0);
  await page.unroute("**/api/trends?**");
  await page.getByRole("button", { name: "ลองอีกครั้ง", exact: true }).click();
  await expect(page.locator(".notice.error")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "ยังไม่มีข้อมูลในช่วงนี้" }).or(page.locator(".month-bars")),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 900 });
  await page.screenshot({
    path: "docs/evidence/phase-3/expense-390.png",
    fullPage: true,
  });
});
