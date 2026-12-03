import assert from "node:assert/strict";

export async function testPhase1(runtime, token) {
  const db = await runtime.getD1Database("DB");
  let checks = 0,
    sequence = 0;
  const key = () => `phase1-synthetic-${String(++sequence).padStart(5, "0")}`;
  async function call(
    path,
    method = "GET",
    body = {},
    mutationKey = key(),
    status = 200,
  ) {
    const response = await runtime.dispatchFetch(
      `https://app.invalid/api${path}`,
      {
        method,
        headers: {
          cookie: `mymoney_session=${encodeURIComponent(token)}`,
          Origin: "https://app.invalid",
          "Content-Type": "application/json",
          "Idempotency-Key": mutationKey,
        },
        ...(method === "GET" ? {} : { body: JSON.stringify(body) }),
      },
    );
    const result = await response.json();
    assert.equal(
      response.status,
      status,
      `${method} ${path}: ${JSON.stringify(result)}`,
    );
    assert.match(response.headers.get("Cache-Control"), /no-store/);
    checks++;
    return result.data ?? result.error;
  }
  const category = (name, kind) => call("/categories", "POST", { name, kind });
  const food = await category("อาหารสมมติ Phase 1", "expense"),
    saving = await category("เก็บสมมติ Phase 1", "saving");
  await call("/categories", "POST", { name: " ", kind: "expense" }, key(), 400);
  await call(
    "/categories",
    "POST",
    { name: "ไม่ถูกต้อง", kind: "income" },
    key(),
    400,
  );
  const disposable = await category("เปลี่ยนชนิดได้", "expense");
  await call(`/categories/${disposable.id}`, "PUT", {
    name: "เปลี่ยนแล้ว",
    kind: "saving",
  });
  const deleteKey = key();
  await call(`/categories/${disposable.id}`, "DELETE", {}, deleteKey);
  await call(`/categories/${disposable.id}`, "DELETE", {}, deleteKey);
  const before = await call("/months/2027-01");
  assert.equal(before.initialized, false);
  assert.equal(before.salarySatang, null);
  checks++;
  await call("/transactions?month=2027-01");
  assert.equal(
    await db.prepare("SELECT month FROM months WHERE month='2027-01'").first(),
    null,
  );
  checks++;
  await call("/settings", "PUT", { defaultSalarySatang: 10000 });
  const concurrent = await Promise.all(
    Array.from({ length: 4 }, () => call("/months/2027-01/prepare", "POST")),
  );
  assert.ok(concurrent.every((result) => result.initialized));
  assert.equal(
    (
      await db
        .prepare(
          "SELECT count(*) AS n FROM transactions WHERE month='2027-01' AND income_kind='salary'",
        )
        .first()
    ).n,
    1,
  );
  checks++;
  await call("/months/2027-01/budgets", "PUT", {
    rows: [
      { categoryId: food.id, amountSatang: 6000 },
      { categoryId: saving.id, amountSatang: 5000 },
    ],
  });
  await call("/months/2027-01/salary", "PUT", { amountSatang: 0 });
  await call("/months/2027-01/prepare", "POST");
  let summary = await call("/months/2027-01");
  assert.equal(summary.salarySatang, 0);
  assert.equal(summary.unallocatedSatang, -11000);
  checks++;
  const create = (categoryId, amountSatang, occurredOn = "2027-01-31") => ({
    type: "expense",
    incomeKind: null,
    categoryId,
    amountSatang,
    occurredOn,
    note: "ทดสอบสมมติ",
  });
  const createKey = key(),
    body = create(food.id, 6500);
  const entry = await call("/transactions", "POST", body, createKey);
  assert.deepEqual(await call("/transactions", "POST", body, createKey), entry);
  await call(
    "/transactions",
    "POST",
    { ...body, amountSatang: 1 },
    createKey,
    409,
  );
  const save = await call("/transactions", "POST", create(saving.id, 6000));
  await call("/transactions", "POST", {
    type: "income",
    incomeKind: "extra",
    categoryId: null,
    amountSatang: 1234,
    occurredOn: "2027-01-31",
    note: "",
  });
  await call(
    "/transactions",
    "POST",
    { ...body, incomeKind: "salary", type: "income", categoryId: null },
    key(),
    400,
  );
  for (const bad of [
    { ...body, amountSatang: 0 },
    { ...body, occurredOn: "2027-02-29" },
    { ...body, note: "ก".repeat(501) },
    { ...body, categoryId: null },
  ])
    await call("/transactions", "POST", bad, key(), 400);
  summary = await call("/months/2027-01");
  assert.equal(summary.expenseSatang, 6500);
  assert.equal(summary.savingSatang, 6000);
  assert.equal(summary.incomeSatang, 1234);
  assert.equal(summary.unallocatedSatang, -11000);
  assert.equal(summary.expenseRemainingSatang, -12500);
  checks++;
  const filtered = await call(
    `/transactions?month=2027-01&kind=saving&categoryId=${saving.id}`,
  );
  assert.deepEqual(filtered.totals, {
    incomeSatang: 0,
    expenseSatang: 0,
    savingSatang: 6000,
  });
  await call(
    `/transactions?month=2027-01&type=income&categoryId=${food.id}`,
    "GET",
    {},
    key(),
    400,
  );
  await call(
    `/transactions?month=2027-01&kind=saving&categoryId=${food.id}`,
    "GET",
    {},
    key(),
    400,
  );
  await call(
    `/categories/${food.id}`,
    "PUT",
    { name: "ล็อกชนิด", kind: "saving" },
    key(),
    409,
  );
  await call(`/categories/${food.id}`, "DELETE", {}, key(), 409);
  await db
    .prepare(
      "INSERT INTO recurring_templates VALUES ('phase1-template',?,1,1,'',1)",
    )
    .bind(food.id)
    .run();
  await call(`/categories/${food.id}`, "PATCH", { action: "archive" });
  assert.equal(
    (
      await db
        .prepare(
          "SELECT active FROM recurring_templates WHERE id='phase1-template'",
        )
        .first()
    ).active,
    0,
  );
  checks++;
  await assert.rejects(() =>
    db
      .prepare(
        "INSERT INTO recurring_templates VALUES ('archived-template',?,1,1,'',1)",
      )
      .bind(food.id)
      .run(),
  );
  checks++;
  await call("/months/2027-01/budgets", "PUT", {
    rows: [{ categoryId: food.id, amountSatang: 6000 }],
  });
  await call("/transactions", "POST", create(food.id, 1), key(), 409);
  await call(`/transactions/${save.id}`, "PUT", create(food.id, 1), key(), 409);
  const editKey = key();
  await call(
    `/transactions/${entry.id}`,
    "PUT",
    { ...body, amountSatang: 6600 },
    editKey,
  );
  await call(`/categories/${food.id}`, "PUT", {
    name: "อาหารเปลี่ยนชื่อสมมติ",
    kind: "expense",
  });
  assert.equal(
    (await call(`/transactions?month=2027-01&categoryId=${food.id}`)).entries[0]
      .categoryName,
    "อาหารเปลี่ยนชื่อสมมติ",
  );
  checks++;
  await call("/months/2027-02/prepare", "POST");
  const feb = await call("/months/2027-02");
  assert.equal(feb.salarySatang, 10000);
  assert.equal(
    feb.rows.find((row) => row.categoryId === saving.id).budgetSatang,
    5000,
  );
  assert.equal(
    feb.rows.some((row) => row.categoryId === food.id),
    false,
  );
  checks++;
  await call(
    `/transactions/${save.id}`,
    "PUT",
    create(saving.id, 6001, "2027-02-01"),
  );
  assert.equal((await call("/months/2027-01")).savingSatang, 0);
  assert.equal((await call("/months/2027-02")).savingSatang, 6001);
  checks++;
  const removeKey = key();
  await call(`/transactions/${save.id}`, "DELETE", {}, removeKey);
  await call(`/transactions/${save.id}`, "DELETE", {}, removeKey);
  assert.equal((await call("/months/2027-02")).savingSatang, 0);
  checks++;
  await call("/months/2027-04/prepare", "POST");
  assert.equal((await call("/months/2027-04")).budgetSatang, 0);
  checks++;
  assert.equal(
    await db.prepare("SELECT month FROM months WHERE month='2027-03'").first(),
    null,
  );
  checks++;
  await db
    .prepare(
      "CREATE TRIGGER fail_init BEFORE INSERT ON budgets WHEN NEW.month='2027-05' BEGIN SELECT RAISE(ABORT,'synthetic'); END",
    )
    .run();
  const initKey = key();
  await call("/months/2027-05/prepare", "POST", {}, initKey, 500);
  assert.equal(
    await db.prepare("SELECT month FROM months WHERE month='2027-05'").first(),
    null,
  );
  assert.equal(
    await db
      .prepare("SELECT key FROM mutation_receipts WHERE key=?")
      .bind(initKey)
      .first(),
    null,
  );
  checks++;
  await db.prepare("DROP TRIGGER fail_init").run();
  await call("/months/2027-05/prepare", "POST", {}, initKey);
  await db
    .prepare(
      "CREATE TRIGGER fail_budget BEFORE UPDATE ON budgets WHEN NEW.category_id=? BEGIN SELECT RAISE(ABORT,'synthetic'); END".replace(
        "?",
        `'${saving.id}'`,
      ),
    )
    .run();
  const budgetKey = key();
  const current = await call("/months/2027-02");
  await call(
    "/months/2027-02/budgets",
    "PUT",
    {
      rows: current.rows.map((row) => ({
        categoryId: row.categoryId,
        amountSatang: 777,
      })),
    },
    budgetKey,
    500,
  );
  assert.equal(
    (await call("/months/2027-02")).budgetSatang,
    current.budgetSatang,
  );
  checks++;
  await db.prepare("DROP TRIGGER fail_budget").run();
  await call(
    "/months/2027-02/budgets",
    "PUT",
    {
      rows: current.rows.map((row) => ({
        categoryId: row.categoryId,
        amountSatang: 777,
      })),
    },
    budgetKey,
  );
  const stable = (await call("/transactions?month=2027-01&kind=expense"))
    .entries;
  assert.deepEqual(
    stable.map((row) => row.id),
    stable
      .map((row) => row.id)
      .sort()
      .reverse(),
  );
  checks++;
  const ordered = (await call("/categories")).map((row) => row.id).reverse();
  const reorderKey = key();
  await call("/categories/reorder", "PUT", { ids: ordered }, reorderKey);
  assert.deepEqual(
    (await call("/categories")).map((row) => row.id),
    ordered,
  );
  checks++;
  await category("เพิ่มหลังเรียง", "expense");
  await call("/categories/reorder", "PUT", { ids: ordered }, reorderKey);
  const salaryId = (
    await call("/transactions?month=2027-01&type=income")
  ).entries.find((row) => row.incomeKind === "salary").id;
  await call(`/transactions/${salaryId}`, "DELETE", {}, key(), 400);
  await call("/months/bad/prepare", "POST", {}, key(), 400);
  await call("/months/1000-01/prepare", "POST");
  assert.equal((await call("/months/1000-01")).initialized, true);
  checks++;
  for (const path of [
    "/categories",
    "/months/2027-01",
    "/transactions?month=2027-01",
    "/setup",
  ]) {
    assert.equal(
      (await runtime.dispatchFetch(`https://app.invalid/api${path}`)).status,
      401,
    );
    checks++;
  }
  console.log(
    `PASS: ${checks} Phase 1 Worker/D1 checks (CRUD, concurrent initialization, atomic rollback/retry, archive/history, totals, cross-month edit)`,
  );
}
