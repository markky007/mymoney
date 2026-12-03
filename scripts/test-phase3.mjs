import assert from "node:assert/strict";
export async function testPhase3(runtime, token) {
  const db = await runtime.getD1Database("DB");
  let checks = 0;
  const call = async (path, status = 200) => {
    const r = await runtime.dispatchFetch(
      `https://app.invalid/api/trends?${path}`,
      { headers: { cookie: `mymoney_session=${encodeURIComponent(token)}` } },
    );
    const body = await r.json();
    assert.equal(r.status, status, JSON.stringify(body));
    checks++;
    return body.data;
  };
  const before = await db.prepare("SELECT COUNT(*) n FROM months").first();
  const empty = await call("month=2040-12&year=2040");
  assert.equal(empty.months.length, 12);
  assert.ok(
    empty.months.every(
      (r) => r.expenseSatang === null && r.valueSatang === null,
    ),
  );
  checks++;
  assert.deepEqual(
    await db.prepare("SELECT COUNT(*) n FROM months").first(),
    before,
  );
  checks++;
  await db
    .prepare(
      "INSERT INTO categories(id,name,kind) VALUES ('history-food','สมมติอาหาร','expense'),('history-saving','สมมติเงินเก็บ','saving')",
    )
    .run();
  for (const [month, income, extra, expense, saving, value] of [
    ["2041-12", 10000, 0, 2000, 1000, 50000],
    ["2042-01", 10000, 5000, 3000, 2000, 55000],
    ["2042-02", 0, 0, 0, 0, null],
    ["2042-03", 0, 0, 0, 0, 0],
  ]) {
    await db
      .prepare("INSERT INTO months VALUES (?,?)")
      .bind(month, "fixture")
      .run();
    for (const [suffix, type, kind, category, amount] of [
      ["salary", "income", "salary", null, income],
      ["extra", "income", "extra", null, extra],
      ["food", "expense", null, "history-food", expense],
      ["saving", "expense", null, "history-saving", saving],
    ]) {
      if (
        (type === "expense" && amount === 0) ||
        (suffix === "extra" && amount === 0)
      )
        continue;
      await db
        .prepare(
          "INSERT INTO transactions(id,type,income_kind,category_id,amount_satang,occurred_on,month) VALUES (?,?,?,?,?,?,?)",
        )
        .bind(
          `history-${month}-${suffix}`,
          type,
          kind,
          category,
          amount,
          `${month}-01`,
          month,
        )
        .run();
    }
    if (value !== null)
      await db
        .prepare(
          "INSERT INTO portfolio_snapshots(id,month,value_satang,note) VALUES (?,?,?,?)",
        )
        .bind(`history-${month}`, month, value, "สมมติ")
        .run();
  }
  await db
    .prepare(
      "INSERT INTO budgets VALUES ('history-budget','2042-01','history-food',3500)",
    )
    .run();
  const history = await call("month=2042-12&year=2042&categoryId=history-food"),
    jan = history.months[0];
  assert.equal(jan.mom, 0.5);
  assert.equal(jan.savingsRate, 2000 / 15000);
  assert.equal(jan.growth, 0.1);
  assert.equal(jan.adjustedGrowth, 0.06);
  assert.equal(jan.budgetSatang, 3500);
  assert.equal(jan.actualSatang, 3000);
  checks += 6;
  assert.equal(history.months[1].valueSatang, null);
  assert.equal(history.months[2].valueSatang, 0);
  assert.equal(history.months[2].growth, null);
  assert.equal(history.months[1].savingsRate, null);
  checks += 4;
  await call("month=invalid", 400);
  await call("month=2042-01&year=0", 400);
  await call("month=2042-01&categoryId=unknown", 400);
  const lower = await call("month=1000-01&year=1000");
  assert.equal(lower.months[0].month, "2026-12");
  checks++;
  const unauthorized = await runtime.dispatchFetch(
    "https://app.invalid/api/trends",
  );
  assert.notEqual(unauthorized.status, 200);
  checks++;
  console.log(
    `PASS: ${checks} Phase 3 compiled Worker checks (history formulas, baseline, gaps, zero, category, read-only, session, validation)`,
  );
}
