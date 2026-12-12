import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";

test("MVP through compiled Worker: setup, budget, entries, history, failures, and responsive layouts", async ({
  page,
  request,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/month?month=2026-12");
  await expect(
    page.getByRole("heading", { name: "เริ่มวางแผนเงินเดือนของคุณ" }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: /เงินเดือนเริ่มต้น/ })
    .fill("12000.00");
  await page.getByRole("checkbox", { name: /อาหารและเครื่องดื่ม/ }).check();
  await page.getByRole("checkbox", { name: /เก็บ\/ลงทุน/ }).check();
  await page
    .getByRole("button", { name: "เริ่มใช้งาน · ตั้งงบภายหลังได้" })
    .click();
  await expect(
    page.getByRole("button", { name: "ตั้งงบเดือนนี้" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "เริ่มวางแผนเงินเดือนของคุณ" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "ตั้งงบเดือนนี้" }).click();
  const dialog = page.getByRole("dialog"),
    budgetEditor = page.getByRole("region", { name: "แก้ไขงบเดือนนี้" });
  await budgetEditor
    .getByRole("textbox", { name: /อาหารและเครื่องดื่ม/ })
    .fill("8000.00");
  await budgetEditor
    .getByRole("textbox", { name: /เก็บ\/ลงทุน/ })
    .fill("5000.00");
  await expect(budgetEditor.getByRole("status")).toContainText(
    "จัดสรรเกินเงินเดือน",
  );
  await budgetEditor
    .getByRole("button", { name: "บันทึกงบ", exact: true })
    .click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("฿8,000.00 / ฿8,000.00")).toHaveCount(0);

  async function add(kind: string, amount: string, category?: string) {
    await page
      .getByRole("button", { name: "เพิ่มรายการ", exact: true })
      .click();
    await dialog.getByRole("button", { name: kind, exact: true }).click();
    await dialog.getByRole("textbox", { name: /จำนวนเงิน/ }).fill(amount);
    if (category)
      await dialog
        .getByRole("combobox", { name: "หมวด", exact: true })
        .selectOption({ label: category });
    await dialog
      .getByRole("button", { name: "บันทึกรายการ", exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
  }
  await add("ใช้จ่าย", "100.25", "อาหารและเครื่องดื่ม");
  await add("เก็บ/ลงทุน", "6000.50", "เก็บ/ลงทุน");
  await add("รายได้เสริม", "1000.00");
  const savingRow = page
    .locator(".budget-row")
    .filter({ hasText: "เก็บ/ลงทุน" });
  await expect(savingRow).toContainText("ถึงแผนแล้ว");
  await expect(savingRow.locator(".negative")).toHaveCount(0);

  // A lost response after a successful write keeps the same idempotency key on retry.
  let loseResponse = true;
  await page.route("**/api/transactions", async (route) => {
    if (route.request().method() === "POST" && loseResponse) {
      loseResponse = false;
      await route.fetch();
      await route.abort("failed");
    } else await route.continue();
  });
  await page.getByRole("button", { name: "เพิ่มรายการ", exact: true }).click();
  await dialog.getByRole("textbox", { name: /จำนวนเงิน/ }).fill("2.75");
  await dialog
    .getByRole("combobox", { name: "หมวด", exact: true })
    .selectOption({ label: "อาหารและเครื่องดื่ม" });
  await dialog
    .getByRole("button", { name: "บันทึกรายการ", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await expect(dialog.getByRole("textbox", { name: /จำนวนเงิน/ })).toHaveValue(
    "2.75",
  );
  await dialog
    .getByRole("button", { name: "บันทึกรายการ", exact: true })
    .click();
  await expect(dialog).toHaveCount(0);
  await page.unroute("**/api/transactions");
  let result = await (
    await request.get("/api/transactions?month=2026-12&kind=expense")
  ).json();
  expect(result.data.entries).toHaveLength(2);
  expect(result.data.totals.expenseSatang).toBe(10300);

  // Session expiry preserves the draft and can be retried after authentication resumes.
  await page.getByRole("button", { name: "เพิ่มรายการ", exact: true }).click();
  await dialog.getByRole("textbox", { name: /จำนวนเงิน/ }).fill("1.00");
  await dialog
    .getByRole("combobox", { name: "หมวด", exact: true })
    .selectOption({ label: "อาหารและเครื่องดื่ม" });
  await page.route("**/api/transactions", (route) =>
    route.continue({
      headers: { ...route.request().headers(), "x-test-session": "off" },
    }),
  );
  await dialog
    .getByRole("button", { name: "บันทึกรายการ", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText("เข้าสู่ระบบ");
  await expect(dialog.getByRole("textbox", { name: /จำนวนเงิน/ })).toHaveValue(
    "1.00",
  );
  await page.unroute("**/api/transactions");
  await dialog
    .getByRole("button", { name: "บันทึกรายการ", exact: true })
    .click();
  await expect(dialog).toHaveCount(0);

  await page.getByRole("link", { name: "รายการ", exact: true }).click();
  await page
    .getByRole("combobox", { name: "ประเภท", exact: true })
    .selectOption("saving");
  await expect(page).toHaveURL(/kind=saving/);
  await expect(page.locator(".entry")).toHaveCount(1);
  await page.locator(".entry").getByRole("button", { name: /แก้ไข/ }).click();
  await dialog.getByLabel("วันที่ (ค.ศ.)").fill("2027-01-01");
  await expect(dialog.getByRole("status")).toContainText("มกราคม 2027");
  await dialog
    .getByRole("button", { name: "บันทึกรายการ", exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "บันทึกไปเดือนอื่น?" })
    .getByRole("button", { name: "บันทึกต่อ", exact: true })
    .click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "ไม่พบรายการที่ตรงกับตัวกรอง" }),
  ).toBeVisible();
  await page.getByLabel("เลือกเดือน (ค.ศ.)").fill("2027-01");
  await expect(page.locator(".entry")).toHaveCount(1);
  await page.locator(".entry").getByRole("button", { name: /ลบ/ }).click();
  await expect(dialog).toContainText("฿6,000.50");
  await dialog.getByRole("button", { name: "ลบรายการ", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "ลบรายการแล้ว" })).toBeVisible();
  await expect(page.locator(".entry")).toHaveCount(0);

  // Dirty draft protection, focus return, and keyboard trap.
  await page.getByRole("button", { name: "เพิ่มรายการ", exact: true }).click();
  await dialog.getByRole("textbox", { name: /จำนวนเงิน/ }).fill("5.00");
  await dialog.getByRole("button", { name: "ปิด", exact: true }).focus();
  await page.keyboard.press("Shift+Tab");
  expect(
    await page.evaluate(() => !!document.activeElement?.closest("dialog")),
  ).toBe(true);
  const discard = page.getByRole("dialog", { name: "ทิ้งการแก้ไขที่ยังไม่บันทึก?" });
  await page.keyboard.press("Escape");
  await expect(discard).toBeVisible();
  await discard.getByRole("button", { name: "กลับไปแก้ต่อ", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "เพิ่มรายการ" })).toBeVisible();
  await page.keyboard.press("Escape");
  await discard.getByRole("button", { name: "ทิ้งการแก้ไข", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "เพิ่มรายการ", exact: true }),
  ).toBeFocused();

  await page.getByRole("link", { name: "ตั้งค่า", exact: true }).click();
  await page.getByRole("button", { name: "หมวดงบ", exact: true }).click();
  await expect(page).toHaveURL(/section=categories/);
  const categoryRows = page.locator(".category-row");
  await expect(categoryRows).toHaveCount(2);
  const originalOrder = await categoryRows.locator("strong").allTextContents();
  await expect(page.getByRole("button", { name: /^เลื่อน .* (ขึ้น|ลง)$/ })).toHaveCount(0);
  const handle = categoryRows.first().getByRole("button", { name: /^จัดลำดับ/ });
  const source = await handle.boundingBox();
  const target = await categoryRows.nth(1).boundingBox();
  if (!source || !target) throw new Error("Missing category drag bounds");
  await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
  await page.mouse.down();
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(categoryRows.first().locator("strong")).toHaveText(originalOrder[1]);
  await page.reload();
  await page.getByRole("button", { name: "หมวดงบ", exact: true }).click();
  await expect(categoryRows.first().locator("strong")).toHaveText(originalOrder[1]);
  await categoryRows.first().getByRole("button", { name: /^จัดลำดับ/ }).press("ArrowDown");
  await expect(categoryRows.locator("strong")).toHaveText(originalOrder);
  await page.setViewportSize({ width: 390, height: 900 });
  await categoryRows.first().scrollIntoViewIfNeeded();
  const touchSource = await categoryRows.first().locator(".category-drag-handle").boundingBox();
  const touchTarget = await categoryRows.nth(1).boundingBox();
  if (!touchSource || !touchTarget) throw new Error("Missing touch drag bounds");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart", touchPoints: [{ x: touchSource.x + 22, y: touchSource.y + 22 }],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove", touchPoints: [{ x: touchTarget.x + 30, y: touchTarget.y + touchTarget.height / 2 }],
  });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(categoryRows.first().locator("strong")).toHaveText(originalOrder[1]);
  await categoryRows.first().getByRole("button", { name: /^จัดลำดับ/ }).press("ArrowDown");
  await expect(categoryRows.locator("strong")).toHaveText(originalOrder);
  await cdp.detach();
  await expect(page.locator(".category-drag-handle").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "/tmp/mymoney-settings-drag-mobile.png", fullPage: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.screenshot({ path: "/tmp/mymoney-settings-drag-desktop.png", fullPage: true });


  await page
    .locator(".category-row")
    .filter({ hasText: "อาหารและเครื่องดื่ม" })
    .getByRole("button", { name: "เก็บถาวร", exact: true })
    .click();
  await dialog.getByRole("button", { name: "เก็บหมวดถาวร", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("link", { name: "รายการ", exact: true }).click();
  await page.getByLabel("เลือกเดือน (ค.ศ.)").fill("2026-12");
  await page.getByRole("button", { name: "ล้างตัวกรอง", exact: true }).click();
  await expect(
    page.locator(".entry").filter({ hasText: "หมวดเก็บถาวร" }),
  ).toHaveCount(3);
  await page.getByRole("link", { name: "เดือนนี้", exact: true }).click();
  await expect(page.locator(".metrics")).toBeVisible();
  await mkdir("docs/evidence/phase-1", { recursive: true });
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator(".metrics")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      `reflow at ${width}`,
    ).toBe(true);
    if (width === 390 || width === 1440)
      await page.screenshot({
        path: `docs/evidence/phase-1/month-${width}.png`,
        fullPage: true,
      });
  }
  await page.setViewportSize({ width: 390, height: 780 });
  await page.getByRole("button", { name: "เพิ่มรายการ", exact: true }).click();
  await dialog.getByRole("textbox", { name: /จำนวนเงิน/ }).fill("99999999.99");
  await dialog.getByRole("button", { name: "เก็บ/ลงทุน", exact: true }).click();
  await dialog
    .getByRole("combobox", { name: "หมวด", exact: true })
    .selectOption({ label: "เก็บ/ลงทุน" });
  await dialog
    .getByLabel("โน้ต")
    .fill("ภาษาไทยทดสอบการพิมพ์และข้อความยาว ".repeat(12));
  await expect(
    dialog.getByRole("button", { name: "บันทึกรายการ", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "docs/evidence/phase-1/entry-390.png",
    fullPage: true,
  });
  await page.keyboard.press("Escape");
  await page
    .getByRole("dialog", { name: "ทิ้งการแก้ไขที่ยังไม่บันทึก?" })
    .getByRole("button", { name: "ทิ้งการแก้ไข", exact: true })
    .click();

  // Failed month loading must never present previous values under the new month.
  await page.route("**/api/months/2027-06", (route) =>
    route.fulfill({
      status: 500,
      json: {
        ok: false,
        error: { code: "INTERNAL", message: "โหลดข้อมูลเดือนนี้ไม่สำเร็จ" },
      },
    }),
  );
  await page.getByLabel("เลือกเดือน (ค.ศ.)").fill("2027-06");
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "โหลดข้อมูลเดือนนี้ไม่สำเร็จ",
  );
  await expect(page.locator(".metrics")).toHaveCount(0);
  await page.unroute("**/api/months/2027-06");
  await page.getByRole("button", { name: "ลองอีกครั้ง", exact: true }).click();
  await expect(page.locator(".metrics")).toBeVisible();
  await page.goBack();
  await expect(page.getByLabel("เลือกเดือน (ค.ศ.)")).toHaveValue("2026-12");
  await expect(page.locator(".month-hero")).toContainText("104.00");
  await page.goForward();
  await expect(page.getByLabel("เลือกเดือน (ค.ศ.)")).toHaveValue("2027-06");
  result = await (await request.get("/api/months/2026-12")).json();
  expect(result.data.expenseSatang).toBe(10400);
  expect(result.data.savingSatang).toBe(0);
  expect(errors).toEqual([]);
});

test("zero salary, long Thai labels, Unicode notes, 200% zoom, keyboard and short viewport", async ({
  page,
  request,
}) => {
  test.setTimeout(90_000);
  const mutate = (path: string, body: unknown, method = "PUT") =>
    request.fetch(`/api${path}`, {
      method,
      headers: {
        Origin: "http://127.0.0.1:3100",
        "Idempotency-Key": crypto.randomUUID(),
      },
      data: body,
    });
  await mutate("/settings", { defaultSalarySatang: 0 });
  const longName = "หมวดทดสอบชื่อภาษาไทยที่ยาวเพื่อยืนยันการตัดบรรทัด"
    .repeat(3)
    .slice(0, 100);
  const category = await (
    await mutate("/categories", { name: longName, kind: "expense" }, "POST")
  ).json();
  for (let i = 0; i < 24; i++)
    await mutate(
      "/categories",
      { name: `หมวดสมมติเพื่อตรวจจำนวนมาก ${i + 1}`, kind: "expense" },
      "POST",
    );
  await page.goto("/month?month=2028-01");
  await expect(page.locator(".income-strip")).toContainText("฿0.00");
  await page.getByRole("button", { name: "เพิ่มรายการ", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: /จำนวนเงิน/ }).fill("0.001");
  await dialog
    .getByRole("combobox", { name: "หมวด", exact: true })
    .selectOption(category.data.id);
  await dialog
    .getByRole("button", { name: "บันทึกรายการ", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText("ทศนิยม");
  await expect(
    dialog.getByRole("textbox", { name: /จำนวนเงิน/ }),
  ).toBeFocused();
  await dialog.getByRole("textbox", { name: /จำนวนเงิน/ }).fill("99999999.99");
  const note = dialog.getByRole("textbox", { name: /^โน้ต/ });
  await note.fill("😀".repeat(501));
  await dialog
    .getByRole("button", { name: "บันทึกรายการ", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText("500");
  await expect(note).toBeFocused();
  await note.dispatchEvent("compositionstart", { data: "ภาษาไทย" });
  await note.fill("ภาษาไทย" + "😀".repeat(493));
  await note.dispatchEvent("compositionend", { data: "ภาษาไทย" });
  await page.setViewportSize({ width: 390, height: 480 });
  await dialog
    .getByRole("button", { name: "บันทึกรายการ", exact: true })
    .scrollIntoViewIfNeeded();
  const box = await dialog
    .getByRole("button", { name: "บันทึกรายการ", exact: true })
    .boundingBox();
  expect(box).not.toBeNull();
  expect(box!.y + box!.height).toBeLessThanOrEqual(480);
  await dialog
    .getByRole("button", { name: "บันทึกรายการ", exact: true })
    .click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator(".month-hero")).toContainText("99,999,999.99");
  await page.setViewportSize({ width: 640, height: 900 });
  await page.evaluate(() => {
    document.body.style.zoom = "2";
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "docs/evidence/phase-1/month-200-percent.png",
    fullPage: true,
  });
  await page.evaluate(() => {
    document.body.style.zoom = "1";
  });
  await page.getByRole("link", { name: "ตั้งค่า", exact: true }).click();
  await page.getByRole("button", { name: "หมวดงบ", exact: true }).click();
  await expect(page.locator(".category-row")).toHaveCount(27);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      `settings reflow at ${width}`,
    ).toBe(true);
  }
  await page.screenshot({
    path: "docs/evidence/phase-1/settings-1440.png",
    fullPage: true,
  });
});
