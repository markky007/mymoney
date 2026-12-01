import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getPlatformProxy } from "wrangler";
import {
  commitMutation,
  MutationConflict,
} from "../src/lib/server/mutations.ts";

const directory = await mkdtemp(join(tmpdir(), "mymoney-d1-"));
let platform;
let checks = 0;
try {
  platform = await getPlatformProxy({
    configPath: "wrangler.jsonc",
    persist: { path: directory },
  });
  let db = platform.env.DB;
  const run = (sql, ...values) =>
    db
      .prepare(sql)
      .bind(...values)
      .run();
  for (const file of (await readdir("drizzle"))
    .filter((file) => file.endsWith(".sql") && !file.startsWith("0003_"))
    .sort()) {
    for (const statement of (await readFile(`drizzle/${file}`, "utf8")).split(
      "--> statement-breakpoint",
    )) {
      if (statement.trim()) await db.prepare(statement).run();
    }
  }
  checks++;
  const reject = async (sql, ...values) => {
    await assert.rejects(() => run(sql, ...values));
    checks++;
  };
  await run("INSERT INTO months VALUES ('2026-11', '2026-11-01T00:00:00Z')");
  await run(
    "INSERT INTO categories(id,name,kind) VALUES ('food','อาหารสมมติ','expense'),('save','เงินเก็บสมมติ','saving')",
  );
  await run("INSERT INTO budgets VALUES ('b','2026-11','food',100)");
  await reject("INSERT INTO budgets VALUES ('b2','2026-11','food',200)");
  await reject("INSERT INTO budgets VALUES ('b2','2026-11','save',-1)");
  await reject("INSERT INTO budgets VALUES ('b2','2026-11','save',1.5)");
  await reject("INSERT INTO budgets VALUES ('b2','2026-11','missing',1)");
  await reject("INSERT INTO months VALUES ('2026-13','now')");
  await reject("UPDATE categories SET kind='saving' WHERE id='food'");
  await reject("DELETE FROM categories WHERE id='food'");
  const insert =
    "INSERT INTO transactions(id,type,income_kind,category_id,amount_satang,occurred_on,month,recurring_template_id) VALUES (?,?,?,?,?,'2026-11-30','2026-11',?)";
  await run(insert, "salary", "income", "salary", null, 0, null);
  await reject(insert, "salary2", "income", "salary", null, 10, null);
  await run(insert, "manual1", "expense", null, "save", 100, null);
  await run(insert, "manual2", "expense", null, "save", 200, null);
  checks++;
  await reject(insert, "bad1", "income", null, null, 100, null);
  await reject(insert, "bad2", "income", "extra", "save", 100, null);
  await reject(insert, "bad3", "expense", null, "save", 0, null);
  await reject(insert, "bad4", "saving", null, "save", 100, null);
  await reject(insert, "bad5", "expense", null, "save", 10_000_000_000, null);
  await reject(
    "INSERT INTO transactions(id,type,category_id,amount_satang,occurred_on,month) VALUES ('bad','expense','food',1,'2026-02-29','2026-11')",
  );
  await reject(
    "INSERT INTO transactions(id,type,category_id,amount_satang,occurred_on,month) VALUES ('bad','expense','food',1,'2026-11-31','2026-11')",
  );
  await reject(
    "INSERT INTO transactions(id,type,category_id,amount_satang,occurred_on,month) VALUES ('bad','expense','food',1,'2026-12-01','2026-11')",
  );
  await run("INSERT INTO recurring_templates VALUES ('r','food',100,31,'',1)");
  await run(insert, "recurring", "expense", null, "food", 100, "r");
  await reject(insert, "recurring2", "expense", null, "food", 100, "r");
  await reject(
    "INSERT INTO recurring_templates VALUES ('bad','food',1,32,'',1)",
  );
  await reject("INSERT INTO portfolio_snapshots VALUES ('v','2026-11',-1,'')");
  await run("INSERT INTO portfolio_snapshots VALUES ('v','2026-11',0,'')");
  await reject("INSERT INTO portfolio_snapshots VALUES ('v2','2026-11',1,'')");
  await run("INSERT INTO settings VALUES ('default_salary_satang','0')");
  await reject("UPDATE settings SET value='1.5'");
  await reject("UPDATE settings SET value='-1'");
  await reject("UPDATE settings SET value='10000000000'");
  await reject("UPDATE settings SET value='01'");
  const mapping = await db
    .prepare(
      "SELECT SUM(t.amount_satang) AS saving FROM transactions t JOIN categories c ON c.id=t.category_id WHERE c.kind='saving' AND t.type='expense'",
    )
    .first();
  assert.equal(mapping.saving, 300);
  checks++;

  const command = () => ({
    key: "synthetic-retry-0001",
    operation: "fixture.category.create",
    requestHash: "hash1",
    response: { id: "retry" },
    statements: [
      db.prepare(
        "INSERT INTO categories(id,name,kind) VALUES ('retry','ทดสอบ retry','expense')",
      ),
    ],
  });
  const results = await Promise.all([
    commitMutation(db, command()),
    commitMutation(db, command()),
  ]);
  assert.deepEqual(results, [{ id: "retry" }, { id: "retry" }]);
  checks++;
  await assert.rejects(
    () => commitMutation(db, { ...command(), requestHash: "different" }),
    MutationConflict,
  );
  checks++;
  await assert.rejects(() =>
    commitMutation(db, {
      ...command(),
      key: "synthetic-failed-001",
      statements: [
        db.prepare(
          "INSERT INTO categories(id,name,kind) VALUES ('rolled-back','rollback','expense')",
        ),
        db.prepare("INSERT INTO budgets VALUES ('fail','2026-11','missing',1)"),
      ],
    }),
  );
  assert.equal(
    await db
      .prepare(
        "SELECT * FROM mutation_receipts WHERE key='synthetic-failed-001'",
      )
      .first(),
    null,
  );
  assert.equal(
    await db.prepare("SELECT * FROM categories WHERE id='rolled-back'").first(),
    null,
  );
  checks++;

  const tables = [
    "categories",
    "months",
    "budgets",
    "transactions",
    "portfolio_snapshots",
    "settings",
    "recurring_templates",
    "mutation_receipts",
  ];
  const snapshot = async () =>
    Promise.all(
      tables.map((table) =>
        db
          .prepare(`SELECT * FROM ${table} ORDER BY 1`)
          .all()
          .then((r) => r.results),
      ),
    );
  const legacy = await snapshot();
  for (const statement of (
    await readFile("drizzle/0003_recurring-history.sql", "utf8")
  ).split("--> statement-breakpoint"))
    if (statement.trim()) await db.prepare(statement).run();
  assert.deepEqual(await snapshot(), legacy);
  checks++;
  assert.equal(
    (
      await db
        .prepare("SELECT * FROM recurring_occurrences WHERE template_id='r'")
        .first()
    ).transaction_id,
    "recurring",
  );
  assert.equal(
    (
      await db
        .prepare("SELECT * FROM recurring_versions WHERE template_id='r'")
        .first()
    ).amount_satang,
    100,
  );
  checks++;
  await platform.dispose();
  platform = await getPlatformProxy({
    configPath: "wrangler.jsonc",
    persist: { path: directory },
  });
  db = platform.env.DB;
  assert.deepEqual(await commitMutation(db, command()), { id: "retry" });
  assert.equal(
    (
      await db
        .prepare("SELECT COUNT(*) AS n FROM categories WHERE id='retry'")
        .first()
    ).n,
    1,
  );
  checks++;
  console.log(
    `PASS: ${checks} D1 checks, including concurrent replay, rollback, and replay after runtime restart`,
  );
} finally {
  await platform?.dispose();
  await rm(directory, { recursive: true, force: true });
}
