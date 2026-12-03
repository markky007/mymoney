import assert from "node:assert/strict";
export async function testPhase2(runtime, token) {
  const db = await runtime.getD1Database("DB");
  const worker = await runtime.getWorker();
  let sequence = 0,
    checks = 0;
  const key = () => `phase2-synthetic-${String(++sequence).padStart(5, "0")}`;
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
    assert.equal(response.status, status, `${path}: ${JSON.stringify(result)}`);
    checks++;
    return result.data;
  }
  const food = await call("/categories", "POST", {
    name: 'สมมติ CSV,"ไทย"\n=1',
    kind: "expense",
  });
  const body = {
    categoryId: food.id,
    amountSatang: 12345,
    dayOfMonth: 31,
    note: "สมมติ",
    active: true,
  };
  const template = await call("/recurring", "POST", body);
  const effective = template.effectiveMonth;
  const [effectiveYear, effectiveNumber] = effective.split("-").map(Number);
  const previous =
    effectiveNumber === 1
      ? `${effectiveYear - 1}-12`
      : `${effectiveYear}-${String(effectiveNumber - 1).padStart(2, "0")}`;
  await call(`/months/${previous}/prepare`, "POST");
  assert.equal(
    (
      await db
        .prepare(
          "SELECT COUNT(*) n FROM transactions WHERE recurring_template_id=? AND month=?",
        )
        .bind(template.id, previous)
        .first()
    ).n,
    0,
  );
  checks++;

  assert.ok(
    effective >
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Bangkok",
        year: "numeric",
        month: "2-digit",
      })
        .format(new Date())
        .split("-")
        .slice(0, 2)
        .join("-"),
  );
  await call("/recurring", "POST", { ...body, dayOfMonth: 32 }, key(), 400);
  const month = effective;
  const prepare = () => call(`/months/${month}/prepare`, "POST");
  await Promise.all([
    prepare(),
    prepare(),
    prepare(),
    worker.scheduled({
      scheduledTime: new Date(`${month}-01T00:00:00+07:00`),
      cron: "0 17 L * *",
    }),
  ]);
  let rows = (await call(`/transactions?month=${month}`)).entries.filter(
    (t) => t.recurringTemplateId === template.id,
  );
  assert.equal(rows.length, 1);
  assert.match(rows[0].occurredOn, /-\d\d$/);
  checks++;
  const actual = rows[0];
  await call(`/recurring/${template.id}`, "PUT", {
    ...body,
    amountSatang: 999,
  });
  await prepare();
  assert.equal(
    (
      await db
        .prepare("SELECT amount_satang FROM transactions WHERE id=?")
        .bind(actual.id)
        .first()
    ).amount_satang,
    12345,
  );
  checks++;
  await call(`/transactions/${actual.id}`, "PUT", {
    type: "expense",
    incomeKind: null,
    categoryId: food.id,
    amountSatang: 111,
    occurredOn: actual.occurredOn,
    note: "แก้เฉพาะครั้ง",
  });
  await prepare();
  assert.equal(
    (
      await db
        .prepare("SELECT amount_satang FROM transactions WHERE id=?")
        .bind(actual.id)
        .first()
    ).amount_satang,
    111,
  );
  checks++;
  await call(`/recurring/${template.id}`, "PUT", { ...body, active: false });
  await prepare();
  assert.equal(
    (
      await db
        .prepare("SELECT amount_satang FROM transactions WHERE id=?")
        .bind(actual.id)
        .first()
    ).amount_satang,
    111,
  );
  checks++;
  await call(`/recurring/${template.id}`, "PUT", body);
  await call(`/transactions/${actual.id}`, "DELETE");
  await prepare();
  assert.equal(
    await db
      .prepare("SELECT id FROM transactions WHERE id=?")
      .bind(actual.id)
      .first(),
    null,
  );
  checks++;
  assert.ok(
    await db
      .prepare(
        "SELECT * FROM recurring_occurrences WHERE template_id=? AND month=?",
      )
      .bind(template.id, month)
      .first(),
  );
  // A February occurrence clamps the 31st; frozen fixture versions avoid dependence on today's date.
  await db
    .prepare(
      "UPDATE recurring_versions SET id=id||':fixture',effective_month='2028-01' WHERE template_id=?",
    )
    .bind(template.id)
    .run();
  await call("/months/2028-02/prepare", "POST");
  assert.equal(
    (
      await db
        .prepare(
          "SELECT occurred_on FROM transactions WHERE recurring_template_id=? AND month='2028-02'",
        )
        .bind(template.id)
        .first()
    ).occurred_on,
    "2028-02-29",
  );
  checks++;
  // Failure after ledger insertion rolls back both statements, then retry succeeds.
  await db
    .prepare(
      "CREATE TRIGGER fixture_phase2_failure BEFORE INSERT ON transactions WHEN NEW.recurring_template_id IS NOT NULL AND NEW.month='2028-03' BEGIN SELECT RAISE(ABORT,'fixture'); END",
    )
    .run();
  await call("/months/2028-03/prepare", "POST", {}, key(), 500);
  assert.equal(
    await db
      .prepare(
        "SELECT * FROM recurring_occurrences WHERE template_id=? AND month='2028-03'",
      )
      .bind(template.id)
      .first(),
    null,
  );
  checks++;
  await db.prepare("DROP TRIGGER fixture_phase2_failure").run();
  await call("/months/2028-03/prepare", "POST");
  assert.equal(
    (
      await db
        .prepare(
          "SELECT COUNT(*) n FROM transactions WHERE recurring_template_id=? AND month='2028-03'",
        )
        .bind(template.id)
        .first()
    ).n,
    1,
  );
  checks++;
  // Snapshots do not initialize a month or alter saving actuals; zero is a saved value.
  const before = await call("/months/2030-06");
  assert.equal(await call("/months/2030-06/snapshot"), null);
  await Promise.all([
    call("/months/2030-06/snapshot", "PUT", { valueSatang: 0, note: "ศูนย์" }),
    call("/months/2030-06/snapshot", "PUT", { valueSatang: 0, note: "ศูนย์" }),
  ]);
  assert.equal((await call("/months/2030-06/snapshot")).valueSatang, 0);
  assert.deepEqual(await call("/months/2030-06"), before);
  checks++;
  await call(
    "/months/2030-06/snapshot",
    "PUT",
    { valueSatang: -1, note: "" },
    key(),
    400,
  );
  const replayKey = key();
  const saved = await call(`/recurring/${template.id}`, "PUT", body, replayKey);
  await call(`/categories/${food.id}`, "PATCH", { action: "archive" });
  assert.deepEqual(
    await call(
      `/recurring/${template.id}`,
      "PUT",
      {
        active: body.active,
        note: body.note,
        dayOfMonth: body.dayOfMonth,
        amountSatang: body.amountSatang,
        categoryId: body.categoryId,
      },
      replayKey,
    ),
    saved,
  );
  checks++;

  await call("/months/2028-04/prepare", "POST");
  assert.equal(
    (
      await db
        .prepare(
          "SELECT COUNT(*) n FROM transactions WHERE recurring_template_id=? AND month='2028-04'",
        )
        .bind(template.id)
        .first()
    ).n,
    0,
  );
  checks++;
  for (const format of [
    "json",
    "transactions",
    "budgets",
    "portfolio_snapshots",
    "categories",
  ]) {
    assert.equal(
      (
        await runtime.dispatchFetch(
          `https://app.invalid/api/export?format=${format}`,
        )
      ).status,
      401,
    );
    checks++;
    const response = await runtime.dispatchFetch(
      `https://app.invalid/api/export?format=${format}`,
      { headers: { cookie: `mymoney_session=${encodeURIComponent(token)}` } },
    );
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-disposition"), /mymoney-/);
    assert.match(response.headers.get("cache-control"), /no-store/);
    if (format === "json") {
      const backup = await response.json();
      assert.equal(backup.money_unit, "satang");
      assert.deepEqual(
        Object.keys(backup.tables).sort(),
        [
          "transactions",
          "budgets",
          "portfolio_snapshots",
          "categories",
          "settings",
          "recurring_templates",
          "months",
          "mutation_receipts",
          "recurring_versions",
          "recurring_occurrences",
        ].sort(),
      );
      assert.ok(
        backup.tables.recurring_occurrences.some(
          (r) => r.transaction_id === actual.id,
        ),
      );
      assert.equal(
        backup.tables.portfolio_snapshots.find((r) => r.month === "2030-06")
          .value_satang,
        0,
      );
      assert.doesNotMatch(
        JSON.stringify(backup),
        /mymoney_session|AUTH_PASSWORD|SESSION_SECRET|privateKey/,
      );
    } else {
      const csv = await response.text();
      assert.match(csv, /\r\n/);
      if (format === "categories") assert.match(csv, /สมมติ CSV,""ไทย""/);
    }
    checks++;
  }
  console.log(
    `PASS: ${checks} Phase 2 Worker checks (Cron/lazy race, clamp, tombstones, edits, rollback retry, snapshots, protected complete exports)`,
  );
}
