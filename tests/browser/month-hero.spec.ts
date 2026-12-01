import { expect, test } from "@playwright/test";
import { categories, summary } from "../fixtures/ui-preview";

test("monthly hero reflects income, deficit, zero income and category navigation", async ({ page }) => {
  let shown = structuredClone(summary);
  await page.route("**/api/**", async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/salary") && route.request().method() === "PUT") {
      const salary = route.request().postDataJSON().amountSatang as number;
      shown = { ...shown, salarySatang: salary, incomeSatang: salary + shown.extraSatang };
    }
    const data = path === "/api/categories" ? categories
      : path === "/api/settings" ? { defaultSalarySatang: 5000000, currency: "THB", timezone: "Asia/Bangkok" }
      : path === "/api/setup" ? { available: false }
      : path === "/api/transactions" ? { entries: [], totals: shown, hasMonthlyEntries: true }
      : shown;
    await route.fulfill({ json: { ok: true, data } });
  });
  await page.goto(`/month?month=${summary.month}`);
  const hero = page.getByRole("region", { name: "ทุกบาท มีภาพรวม" });
  await expect(hero).toBeVisible();
  await expect(hero.locator(".hero-income > strong")).toHaveText("฿55,000.00");
  await expect(hero.locator(".hero-stat-remaining > dd").first()).toHaveText("฿12,500.00");
  await expect(hero.locator(".hero-stat-expense .hero-percentage")).toHaveText("50% ของรายได้");
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 960 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `/tmp/mymoney-hero-${width}.png`, fullPage: true });
  }
  await hero.getByRole("button", { name: "แก้เงินเดือน" }).click();
  await page.getByRole("dialog").getByLabel("จำนวนเงิน (บาท)").fill("60000");
  await page.getByRole("button", { name: "บันทึกเงินเดือน", exact: true }).click();
  await expect(hero.locator(".hero-income > strong")).toHaveText("฿65,000.00");
  await expect(hero.locator(".hero-stat-remaining > dd").first()).toHaveText("฿22,500.00");
  await hero.getByRole("link").filter({ hasText: "ที่พักและสาธารณูปโภค" }).click();
  await expect(page).toHaveURL(/kind=expense&categoryId=demo-1/);
  shown = { ...summary, incomeSatang: 1000000, salarySatang: 500000, expenseSatang: 2750000 };
  await page.goto(`/month?month=${summary.month}`);
  await expect(hero.locator(".hero-deficit")).toContainText("฿32,500.00");
  await expect(hero.locator(".hero-flow")).toHaveCount(0);
  await expect(hero.locator(".hero-stat-expense .hero-percentage")).toHaveText("275% ของรายได้");
  shown = { ...summary, incomeSatang: 0, salarySatang: 0, extraSatang: 0, expenseSatang: 0, savingSatang: 0, rows: [] };
  await page.reload();
  await expect(hero).toContainText("ยังไม่มีรายได้ในเดือนนี้");
  await expect(hero).toContainText("ยังไม่มีค่าใช้จ่ายในเดือนนี้");
  await expect(hero).not.toContainText("NaN");
  shown = { ...summary, month: "2026-10", incomeSatang: 6000000, salarySatang: 5500000 };
  await page.locator('input[type="month"]').fill("2026-10");
  await expect(hero.locator(".hero-income > strong")).toHaveText("฿60,000.00");
});

test("monthly hero groups categories after the five largest", async ({ page }) => {
  const rows = Array.from({ length: 7 }, (_, i) => ({ ...summary.rows[0], categoryId: `category-${i}`, name: `หมวด ${i + 1}`, actualSatang: (7 - i) * 10000 }));
  await page.route("**/api/**", async route => {
    const path = new URL(route.request().url()).pathname;
    const data = path === "/api/categories" ? categories
      : path === "/api/settings" ? { defaultSalarySatang: 5000000, currency: "THB", timezone: "Asia/Bangkok" }
      : path === "/api/setup" ? { available: false }
      : { ...summary, expenseSatang: 280000, rows };
    await route.fulfill({ json: { ok: true, data } });
  });
  await page.goto(`/month?month=${summary.month}`);
  await expect(page.locator(".hero-category-list a")).toHaveCount(5);
  await expect(page.locator(".hero-category-list a").first()).toContainText("หมวด 1");
  await expect(page.locator(".hero-other")).toContainText("อื่น ๆ (2 หมวด)");
  await expect(page.locator(".hero-other")).toContainText("฿300.00");
  await expect(page.locator(".hero-other")).toContainText("10.7%");
});
