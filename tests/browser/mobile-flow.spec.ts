import { devices, expect, test } from "@playwright/test";

// Specs share one D1 database and mvp.spec.ts expects an empty one (onboarding, exact category counts).
// This spec creates its own category and month, so playwright.config.ts runs it as a project after "main".
test.use({ ...devices["iPhone 17"], browserName: "webkit" });

const month = "2031-03";

test("iPhone 17: add, edit, delete and budget flows through the sheets", async ({ page, request }) => {
  test.setTimeout(120_000);
  const write = async (path: string, body: unknown, method: "post" | "put" = "post") => {
    const response = await request[method](`/api${path}`, {
      data: body,
      headers: { Origin: "http://127.0.0.1:3100", "Idempotency-Key": crypto.randomUUID() },
    });
    expect(response.ok()).toBeTruthy();
    return (await response.json()).data;
  };
  const name = `ทดสอบมือถือ ${Date.now() % 100000}`;
  await write("/categories", { name, kind: "expense" });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto(`/month?month=${month}`);
  const add = page.getByRole("button", { name: "เพิ่มรายการ", exact: true });
  const sheet = page.getByRole("dialog", { name: "เพิ่มรายการ" });

  // Add: amount comes first and is focused; one tap on a category chip; save closes the sheet.
  await add.tap();
  await expect(sheet).toBeVisible();
  const amount = sheet.getByRole("textbox", { name: "จำนวนเงิน (บาท)" });
  await expect(amount).toBeFocused();
  const fields = await sheet.locator("input, textarea").evaluateAll(
    (nodes) => nodes.map((node) => (node as HTMLInputElement).name),
  );
  expect(fields.indexOf("amountSatang")).toBeLessThan(fields.indexOf("categoryId"));
  await amount.fill("120.50");
  await sheet.locator("label.chip").filter({ hasText: name }).tap();
  await expect(sheet.getByRole("radio", { name, exact: true })).toBeChecked();
  await sheet.getByRole("button", { name: "บันทึกรายการ", exact: true }).tap();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "บันทึกรายการแล้ว" })).toBeVisible();

  // Edit from the list: the row opens the sheet with the amount selected for replacement.
  await page.goto(`/transactions?month=${month}`);
  const row = page.locator(".transaction-row").filter({ hasText: name });
  await expect(row).toHaveCount(1);
  await expect(row.getByRole("button", { name: /^ลบ/ })).toBeHidden();
  await row.getByRole("button", { name: /^แก้ไข/ }).tap();
  const editor = page.getByRole("dialog", { name: "แก้ไขรายการ" });
  await expect(editor).toBeVisible();
  const editAmount = editor.getByRole("textbox", { name: "จำนวนเงิน (บาท)" });
  await expect(editAmount).toHaveValue("120.50");
  expect(await editAmount.evaluate((el: HTMLInputElement) => el.selectionEnd! - el.selectionStart!)).toBe(6);
  await editAmount.fill("99");
  await editor.getByRole("button", { name: "บันทึกรายการ", exact: true }).tap();
  await expect(editor).toHaveCount(0);
  await expect(row).toContainText("฿99.00");

  // Delete lives inside the edit sheet and still asks for confirmation.
  await row.getByRole("button", { name: /^แก้ไข/ }).tap();
  await editor.getByRole("button", { name: "ลบรายการนี้", exact: true }).tap();
  await page.getByRole("dialog", { name: "ลบรายการนี้?" }).getByRole("button", { name: "ลบรายการ", exact: true }).tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(row).toHaveCount(0);

  // Budget for one category without opening the whole-month editor.
  await page.goto(`/month?month=${month}`);
  await page.getByRole("button", { name: `แก้งบ ${name}` }).tap();
  const budget = page.getByRole("dialog", { name: `งบ ${name}` });
  await budget.getByRole("textbox", { name: "งบเดือนนี้ (บาท)" }).fill("5000");
  await budget.getByRole("button", { name: "บันทึกงบหมวดนี้", exact: true }).tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".budget-row").filter({ hasText: name })).toContainText("฿5,000.00");

  // Dismissing: a clean sheet follows a downward drag out; a dirty one springs back and asks first.
  const handle = () => page.locator("dialog.entry-panel .dialog-head");
  const drag = async () => {
    const box = (await handle().boundingBox())!;
    const x = box.x + box.width / 2, y = box.y + 12;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 120, { steps: 6 });
    await page.mouse.move(x, y + 420, { steps: 6 });
    await page.mouse.up();
  };
  await add.tap();
  await expect(sheet).toBeVisible();
  await page.waitForTimeout(400);
  await drag();
  await expect(sheet).toHaveCount(0);

  await add.tap();
  await expect(sheet).toBeVisible();
  await sheet.getByRole("textbox", { name: "จำนวนเงิน (บาท)" }).fill("5");
  await page.waitForTimeout(400);
  await drag();
  const discard = page.getByRole("dialog", { name: "ทิ้งการแก้ไขที่ยังไม่บันทึก?" });
  await expect(discard).toBeVisible();
  await discard.getByRole("button", { name: "กลับไปแก้ต่อ", exact: true }).tap();
  await expect(sheet).toBeVisible();
  await expect(sheet).not.toHaveAttribute("data-closing", "");
  await sheet.getByRole("button", { name: "ปิด", exact: true }).tap();
  await discard.getByRole("button", { name: "ทิ้งการแก้ไข", exact: true }).tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(errors).toEqual([]);
});
