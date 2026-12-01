import { expect, test } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";

test("Phase 2 settings, protected download, recurring actual and snapshot on mobile/desktop", async ({
  page,
  request,
}) => {
  const key = () => crypto.randomUUID();
  const write = async (path: string, body: unknown) => {
    const response = await request.post(`/api${path}`, {
      data: body,
      headers: { Origin: "http://127.0.0.1:3100", "Idempotency-Key": key() },
    });
    expect(response.ok()).toBeTruthy();
    return (await response.json()).data;
  };
  const category = await write("/categories", {
    name: "สมมติ Phase 2",
    kind: "saving",
  });
  await page.goto("/settings");
  await page
    .getByRole("button", { name: "เพิ่มรายการประจำ", exact: true })
    .click();
  const recurring = page.locator("section").filter({
    has: page.getByRole("heading", { name: "รายการประจำ", exact: true }),
  });
  await recurring
    .getByRole("combobox", { name: "หมวด", exact: true })
    .selectOption(category.id);
  await recurring
    .getByRole("textbox", { name: "จำนวนเงิน (บาท)" })
    .fill("123.45");
  await recurring
    .getByRole("spinbutton", { name: "วันที่ของเดือน" })
    .fill("31");
  await recurring
    .getByRole("button", { name: "บันทึกรายการประจำ", exact: true })
    .click();
  await expect(
    recurring.getByRole("button", { name: "แก้ไขรายการประจำ" }),
  ).toBeVisible();
  const templates = (await (await request.get("/api/recurring")).json()).data;
  const template = templates.find(
    (t: { category_id: string }) => t.category_id === category.id,
  );
  await write(`/months/${template.effective_month}/prepare`, {});
  await page.goto(`/month?month=${template.effective_month}`);
  await expect(page.getByText(/ยอดจริงรวมรายการประจำในอนาคต/)).toBeVisible();
  await expect(
    page.getByText("รายการประจำ · อนาคต (รวมในยอดจริงแล้ว)"),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "บันทึกมูลค่าพอร์ตสิ้นเดือน" })
    .click();
  await expect(
    page.getByText("ยังไม่ได้บันทึกมูลค่าพอร์ตเดือนนี้"),
  ).toBeVisible();
  await page.getByRole("textbox", { name: "มูลค่าพอร์ต (บาท)" }).fill("0");
  await page
    .getByRole("button", { name: "บันทึกมูลค่าพอร์ต", exact: true })
    .click();
  await expect(page.getByText("บันทึกไว้ ฿0.00 บาท")).toBeVisible();
  await page.reload();
  await expect(page.getByText("บันทึกไว้ ฿0.00 บาท")).toBeVisible();
  await page.goto("/settings");
  // Error keeps the export action available for retry and never claims success.
  await page.route("**/api/export?format=json", (route) =>
    route.fulfill({ status: 500, body: "error" }),
  );
  await page.getByRole("button", { name: "JSON ทั้งระบบ" }).click();
  await expect(page.locator(".notice.error")).toContainText("ส่งออกไม่สำเร็จ");
  await page.unroute("**/api/export?format=json");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "JSON ทั้งระบบ" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(
    /^mymoney-backup-\d{4}-\d{2}-\d{2}\.json$/,
  );
  const backup = JSON.parse(await readFile((await download.path())!, "utf8"));
  expect(
    backup.tables.recurring_occurrences.some(
      (row: { template_id: string }) => row.template_id === template.id,
    ),
  ).toBeTruthy();
  await mkdir("docs/evidence/phase-2", { recursive: true });
  await download.saveAs("docs/evidence/phase-2/backup-fixture.json");
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(
      page.getByRole("button", { name: "JSON ทั้งระบบ" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: `docs/evidence/phase-2/settings-${width}.png`,
      fullPage: true,
    });
    await page.goto(`/trends?month=${template.effective_month}`);
    await expect(page.getByText("บันทึกไว้ ฿0.00 บาท")).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: `docs/evidence/phase-2/snapshot-${width}.png`,
      fullPage: true,
    });
    await page.goto("/settings");
  }
});
