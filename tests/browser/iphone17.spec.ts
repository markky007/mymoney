import { devices, expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { categories, entries, history, month, summary } from "../fixtures/ui-preview";

test.use({ ...devices["iPhone 17"], browserName: "webkit" });

test("iPhone 17 Safari: portrait, landscape, touch, tables and short form viewport", async ({ page }) => {
  test.setTimeout(120000);
  let shownSummary = structuredClone(summary);
  await page.route("**/api/**", async route => {
    const path = new URL(route.request().url()).pathname;
    const data = path === "/api/categories" ? categories
      : path === "/api/settings" ? { defaultSalarySatang: 5000000, currency: "THB", timezone: "Asia/Bangkok" }
      : path === "/api/setup" ? { available: false }
      : path === "/api/recurring" ? []
      : path === "/api/trends" ? history
      : path.endsWith("/snapshot") ? null
      : path === "/api/transactions" ? { entries, totals: { incomeSatang: 5500000, expenseSatang: 2750000, savingSatang: 1500000 }, hasMonthlyEntries: true }
      : shownSummary;
    await route.fulfill({ json: { ok: true, data } });
  });
  const directory = ".impeccable/review/iphone17";
  await mkdir(directory, { recursive: true });
  const surfaces = [
    ["month", "/month"], ["transactions", "/transactions"],
    ["trends", "/trends?year=2026"], ["portfolio", "/trends?year=2026&tab=portfolio"],
    ["settings", "/settings"], ["categories", "/settings?section=categories"],
  ];
  for (const [orientation, device] of [["portrait", devices["iPhone 17"]], ["landscape", devices["iPhone 17 landscape"]]] as const) {
    await page.setViewportSize(device.viewport);
    for (const [name, path] of surfaces) {
      await page.goto(`${path}${path.includes("?") ? "&" : "?"}month=${month}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("status", { name: "กำลังโหลดข้อมูล" })).toHaveCount(0);
      if (name === "trends" || name === "portfolio") await expect(page.locator(".month-bars")).toHaveCount(1);
      if (name === "settings") await expect(page.getByRole("button", { name: "JSON ทั้งระบบ" })).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} ${orientation}`).toBe(true);
      await expect(page.locator('meta[name="viewport"]')).toHaveAttribute("content", /viewport-fit=cover/);
      if (name !== "settings" && name !== "categories") {
        const monthInput = await page.locator(".month-bar input").boundingBox();
        expect(monthInput!.height, "month picker touch target").toBe(48);
        const currentMonth = page.getByRole("button", { name: "เดือนปัจจุบัน", exact: true });
        // The shortcut only appears when another month is open, so it does not depend on today's date.
        if (await currentMonth.count()) {
          const bounds = (await currentMonth.boundingBox())!;
          expect(bounds.height, "current month touch target").toBe(48);
          const monthField = await page.locator(".month-field").boundingBox();
          // Intentional: the shortcut now sits in the title row above the sticky month switcher, not below it.
          expect(bounds.y + bounds.height, "current-month button leaves space above the month field").toBeLessThanOrEqual(monthField!.y - 4);
        }
        for (const step of await page.locator(".month-stepper .step").all()) expect((await step.boundingBox())!.height, "month stepper touch target").toBeGreaterThanOrEqual(44);
        await expect(page.locator(".month-value")).toContainText("2026");
        await expect(page.locator(".month-value")).not.toContainText(/2569|BE/);
        if (name === "month" || name === "transactions") {
          const add = await page.getByRole("button", { name: "เพิ่มรายการ", exact: true }).boundingBox();
          const dock = await page.getByRole("navigation", { name: "เมนูหลัก" }).boundingBox();
          const viewport = page.viewportSize()!;
          if (viewport.width < 1024) {
            expect(add!.y + add!.height, "add entry floats above the dock").toBeLessThanOrEqual(dock!.y);
            expect(add!.y, "add entry sits in the lower half (thumb reach)").toBeGreaterThan(viewport.height / 2);
            expect(add!.height, "add entry touch target").toBeGreaterThanOrEqual(44);
          }
        }
      }
      for (const select of await page.getByRole("combobox").all()) {
        expect((await select.boundingBox())!.height, `select touch target ${name}`).toBeGreaterThanOrEqual(44);
      }
      const links = page.getByRole("navigation", { name: "เมนูหลัก" }).getByRole("link");
      for (const link of await links.all()) expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      if (name === "month") {
        const metrics = page.locator(".metrics .metric-card");
        for (const amount of await metrics.locator(":scope > strong").all()) expect((await amount.boundingBox())!.height).toBeLessThan(50);
        if (orientation === "portrait") {
          expect((await metrics.last().boundingBox())!.y + (await metrics.last().boundingBox())!.height).toBeLessThan(600);
        }
      }
      await page.screenshot({ path: `${directory}/${name}-${orientation}.png`, fullPage: true, scale: "css" });
    }
  }
  await page.setViewportSize(devices["iPhone 17"].viewport);
  await page.goto(`/trends?month=${month}&year=2026`);
  const column = page.locator(".month-bar-col").first();
  await column.tap();
  await expect(column).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".month-list")).toBeHidden();
  await page.getByText("ดูตัวเลขทุกเดือน").tap();
  await expect(page.locator(".month-list")).toBeVisible();
  await page.getByRole("navigation", { name: "เมนูหลัก" }).getByRole("link", { name: "เดือนนี้" }).tap();
  await page.getByRole("button", { name: "เพิ่มรายการ", exact: true }).tap();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const amount = dialog.getByRole("textbox", { name: "จำนวนเงิน (บาท)" });
  // iOS zooms into inputs below 16px; the hero amount is larger on purpose.
  expect(parseFloat(await amount.evaluate(el => getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
  await amount.fill("1234.50");
  await page.screenshot({ path: `${directory}/entry-portrait.png`, scale: "css" });
  // A reduced visual area checks layout resilience; this does not emulate a physical iOS keyboard.
  await page.setViewportSize({ width: 402, height: 380 });
  await dialog.getByRole("textbox", { name: "โน้ต" }).focus();
  const save = dialog.getByRole("button", { name: "บันทึกรายการ", exact: true });
  await save.scrollIntoViewIfNeeded();
  const saveBounds = await save.boundingBox();
  expect(saveBounds!.y + saveBounds!.height).toBeLessThanOrEqual(381);
  await page.screenshot({ path: `${directory}/entry-short.png`, scale: "css" });
  await dialog.getByRole("button", { name: "ปิด", exact: true }).tap();
  await page.getByRole("dialog", { name: "ทิ้งการแก้ไขที่ยังไม่บันทึก?" }).getByRole("button", { name: "ทิ้งการแก้ไข", exact: true }).tap();
  await page.setViewportSize(devices["iPhone 17"].viewport);
  shownSummary = { ...summary, expenseSatang: 9999999999, expenseRemainingSatang: -9999999999 };
  await page.reload();
  await expect(page.getByText("รายจ่ายเกินงบ", { exact: true })).toBeVisible();
  for (const amount of await page.locator(".metrics .metric-card > strong").all()) expect((await amount.boundingBox())!.height).toBeLessThan(50);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `${directory}/month-large.png`, fullPage: true, scale: "css" });
});
