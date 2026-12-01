import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";

import { month, categories, entries, summary, history } from "../fixtures/ui-preview";

test("shared UI: balanced layout, responsive pages, full amounts and empty states", async ({page}) => {
  test.setTimeout(120000);
  let shownSummary = structuredClone(summary);
  await page.route("**/api/**", async route => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const data = path === "/api/categories" ? categories
      : path === "/api/settings" ? {defaultSalarySatang: 5000000, currency: "THB", timezone: "Asia/Bangkok"}
      : path === "/api/setup" ? {available: false}
      : path === "/api/recurring" ? []
      : path === "/api/trends" ? history
      : path.endsWith("/snapshot") ? null
      : path === "/api/transactions" ? {entries, totals: {incomeSatang: 5500000, expenseSatang: 2750000, savingSatang: 1500000}, hasMonthlyEntries: true}
      : shownSummary;
    await route.fulfill({json: {ok: true, data}});
  });
  await mkdir(".impeccable/review/iphone17-regression", {recursive: true});
  const surfaces = [
    ["month", "/month"], ["transactions", "/transactions"],
    ["trends", "/trends?year=2026"], ["portfolio", "/trends?year=2026&tab=portfolio"],
    ["settings", "/settings"], ["categories", "/settings?section=categories"],
  ];
  for (const [name, path] of surfaces) {
    for (const width of [375, 552, 768, 1024, 1440]) {
      await page.setViewportSize({width, height: 960});
      await page.goto(`${path}${path.includes("?") ? "&" : "?"}month=${month}`);
      await expect(page.getByRole("heading", {level: 1})).toBeVisible();
      await expect(page.getByRole("status", {name: "กำลังโหลดข้อมูล"})).toHaveCount(0);
      if (name === "trends" || name === "portfolio") await expect(page.locator(".chart-section")).toHaveCount(4);
      if (name === "settings") await expect(page.getByRole("button", {name: "JSON ทั้งระบบ"})).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} at ${width}`).toBe(true);
      if (name === "month") {
        for (const amount of await page.locator(".metrics .metric-card > strong").all()) {
          expect((await amount.boundingBox())!.height, `summary amount at ${width}`).toBeLessThan(50);
        }
        const panels = await page.locator(".budget-panel").evaluateAll(nodes => nodes.map(n => { const b = n.getBoundingClientRect(); return {x:b.x,y:b.y,w:b.width}; }));
        if (width === 1440) {
          expect(Math.abs(panels[0].w - panels[1].w)).toBeLessThan(1);
          expect(panels[0].y).toBe(panels[1].y);
        } else expect(panels[1].y).toBeGreaterThan(panels[0].y);
      }
      if (width === 375 || width === 552 || width === 1440) await page.screenshot({path: `.impeccable/review/iphone17-regression/${name}-${width}.png`, fullPage: true});
    }
  }
  await page.goto(`/month?month=${month}`);
  await page.getByRole("button", {name: "เพิ่มรายการ", exact: true}).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.screenshot({path: ".impeccable/review/iphone17-regression/entry-1440.png", fullPage: false});
  await page.setViewportSize({width:375,height:960});
  await page.screenshot({path: ".impeccable/review/iphone17-regression/entry-375.png", fullPage: false});
  await page.getByRole("button", {name:"ปิด",exact:true}).click();

  shownSummary = {...structuredClone(summary), expenseSatang: 9999999999, expenseRemainingSatang: -9999999999,
    rows: Array.from({length:27}, (_, i) => ({...summary.rows[i % 6], categoryId:`long-${i}`, name:"หมวดสมมติชื่อยาวสำหรับตรวจการจัดวางและการตัดบรรทัดอย่างถูกต้อง", actualSatang:9999999999, remainingSatang:-9999999999})),
    recent: [{...entries[0], note:"ข้อมูลสมมติข้อความยาว ".repeat(24)}]};
  await page.reload();
  await expect(page.getByText("รายจ่ายเกินงบ", {exact:true})).toBeVisible();
  for (const width of [320, 375, 552, 768, 1024, 1440]) {
    await page.setViewportSize({width,height:960});
    for (const amount of await page.locator(".metrics .metric-card > strong").all()) {
      expect((await amount.boundingBox())!.height, `long amount at ${width}`).toBeLessThan(50);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.setViewportSize({width:375,height:960});
  const amounts = page.locator(".metrics .metric-card > strong");
  expect(await amounts.first().textContent()).toBe("฿99,999,999.99");
  const amountBox = await amounts.first().boundingBox();
  expect(amountBox!.height).toBeLessThan(50);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({path:".impeccable/review/iphone17-regression/month-long-375.png",fullPage:true});

  shownSummary = {...summary, rows: [], recent: [], expenseSatang:0, savingSatang:0, expenseRemainingSatang:0, salarySatang:0, extraSatang:0, unallocatedSatang:0};
  await page.reload();
  await expect(page.getByRole("heading", {name:"เริ่มจากหมวดงบที่คุณใช้จริง"})).toBeVisible();
  await expect(page.locator(".budget-head")).toHaveCount(0);
  await page.screenshot({path:".impeccable/review/iphone17-regression/month-empty-375.png",fullPage:true});
});
