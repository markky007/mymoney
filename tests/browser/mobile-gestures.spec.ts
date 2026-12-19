import { devices, expect, test } from "@playwright/test";
import { categories, entries, history, month, summary } from "../fixtures/ui-preview";

test.use({ ...devices["iPhone 17"], browserName: "webkit" });

test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const data = path === "/api/categories" ? categories
      : path === "/api/settings" ? { defaultSalarySatang: 5000000, currency: "THB", timezone: "Asia/Bangkok" }
      : path === "/api/setup" ? { available: false }
      : path === "/api/recurring" ? []
      : path === "/api/trends" ? history
      : path.endsWith("/snapshot") ? null
      : path === "/api/transactions" ? { entries, totals: { incomeSatang: 5500000, expenseSatang: 2750000, savingSatang: 1500000 }, hasMonthlyEntries: true }
      : summary;
    await route.fulfill({ json: { ok: true, data } });
  });
});

// Pointer-event drag: covers the swipe hooks (pull-to-refresh uses Touch Events and needs a real device).
const drag = async (page: import("@playwright/test").Page, x0: number, x1: number, y: number) => {
  await page.mouse.move(x0, y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(x0 + ((x1 - x0) * i) / 8, y);
  await page.mouse.up();
};

test("swiping a row reveals edit/delete; delete still asks, a tap on an open row only closes it", async ({ page }) => {
  await page.goto(`/transactions?month=${month}`);
  const row = page.locator(".transaction-row").nth(1);
  await row.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 300));
  const y = (await row.boundingBox())!.y + (await row.boundingBox())!.height / 2;
  const swipeRow = page.locator(".swipe-row").nth(1);

  await drag(page, 300, 100, y);
  await expect(swipeRow).toHaveAttribute("data-side", "left");
  await expect(page.getByRole("dialog")).toHaveCount(0); // the lift-off click is swallowed
  await page.mouse.click(150, y);
  await expect(page.getByRole("dialog")).toHaveCount(0); // tap on an open row closes it
  await expect(swipeRow).not.toHaveAttribute("data-side", /.+/);

  await drag(page, 300, 100, y);
  await swipeRow.locator(".swipe-delete").click();
  await expect(page.getByRole("dialog", { name: "ลบรายการนี้?" })).toBeVisible();
  await page.getByRole("button", { name: "ยกเลิก", exact: true }).click();

  await drag(page, 80, 300, y);
  await expect(swipeRow).toHaveAttribute("data-side", "right");
  await swipeRow.locator(".swipe-edit").click();
  await expect(page.getByRole("dialog", { name: "แก้ไขรายการ" })).toBeVisible();
});

test("swiping page content changes month; the month switcher stays pinned while scrolling", async ({ page }) => {
  await page.goto(`/month?month=${month}`);
  const label = page.locator(".month-value");
  const before = await label.innerText();
  await page.evaluate(() => window.scrollTo(0, 600));
  const top = (await page.locator(".month-stepper").boundingBox())!.y;
  expect(top, "month switcher sticks to the top edge").toBeLessThan(12);
  await page.evaluate(() => window.scrollTo(0, 0));
  await drag(page, 300, 60, 500);
  await expect(label).not.toHaveText(before);
  await drag(page, 60, 330, 500);
  await expect(label).toHaveText(before);
});

test("leaving a page with unsaved changes asks in a sheet, not window.confirm", async ({ page }) => {
  let native = 0;
  page.on("dialog", (d) => { native++; void d.dismiss(); });
  await page.goto(`/settings?month=${month}`);
  const salary = page.getByRole("textbox", { name: "เงินเดือนเริ่มต้น (บาท)" });
  await salary.fill("123");
  await expect(page.getByRole("navigation", { name: "เมนูหลัก" })).toBeHidden(); // keyboard up: the dock steps aside
  await salary.blur();
  await page.getByRole("navigation", { name: "เมนูหลัก" }).getByRole("link", { name: "รายการ" }).click();
  const sheet = page.getByRole("dialog", { name: "ทิ้งการแก้ไขที่ยังไม่บันทึก?" });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: "ทิ้งการแก้ไข", exact: true }).click();
  await expect(page).toHaveURL(/\/transactions/);
  expect(native).toBe(0);
});
