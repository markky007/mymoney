import { handle, conflict } from "@/lib/server/http";
import { parseMonth } from "@/lib/domain/calendar";
import { assertSatang } from "@/lib/domain/money";
import { commitMutation, requestHash } from "@/lib/server/mutations";
export const GET = (request: Request) =>
  handle(request, async (env) => ({
    available: !(await env.DB.prepare(
      "SELECT month FROM months LIMIT 1",
    ).first()),
  }));
export const POST = (request: Request) =>
  handle(request, async (env, input, key) => {
    if (
      typeof input.month !== "string" ||
      typeof input.defaultSalarySatang !== "number" ||
      !Array.isArray(input.categories)
    )
      throw new TypeError("ข้อมูลเริ่มต้นไม่ครบ");
    const month = parseMonth(input.month),
      amount = assertSatang(input.defaultSalarySatang);
    const categories = input.categories.map((value: unknown) => {
      if (!value || typeof value !== "object")
        throw new TypeError("หมวดไม่ถูกต้อง");
      const c = value as Record<string, unknown>;
      if (
        typeof c.name !== "string" ||
        !c.name.trim() ||
        [...c.name.trim()].length > 100 ||
        (c.kind !== "expense" && c.kind !== "saving")
      )
        throw new TypeError("หมวดไม่ถูกต้อง");
      return { name: c.name.trim(), kind: c.kind };
    });
    const mutation = {
      key,
      operation: "setup",
      requestHash: await requestHash(
        JSON.stringify({ month, amount, categories }),
      ),
      response: { month },
    };
    if (
      await env.DB.prepare("SELECT key FROM mutation_receipts WHERE key=?")
        .bind(key)
        .first()
    )
      return commitMutation(env.DB, { ...mutation, statements: [] });
    if (await env.DB.prepare("SELECT month FROM months LIMIT 1").first())
      throw conflict("เริ่มใช้งานแล้ว กรุณาโหลดหน้าใหม่");
    return commitMutation(env.DB, {
      ...mutation,
      statements: [
        env.DB.prepare(
          "INSERT INTO settings(key,value) VALUES ('default_salary_satang',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
        ).bind(String(amount)),
        ...categories.map((c, index) =>
          env.DB.prepare(
            "INSERT INTO categories(id,name,kind,sort_order) VALUES (?,?,?,?)",
          ).bind(`setup-${index}`, c.name, c.kind, index),
        ),
        env.DB.prepare("INSERT INTO months VALUES (?,?)").bind(
          month,
          new Date().toISOString(),
        ),
        env.DB.prepare(
          "INSERT INTO transactions(id,type,income_kind,amount_satang,occurred_on,month) VALUES (?,'income','salary',?,?,?)",
        ).bind(`salary:${month}`, amount, `${month}-01`, month),
        env.DB.prepare(
          "INSERT INTO budgets SELECT ?||':'||id,?,id,0 FROM categories WHERE archived_at IS NULL",
        ).bind(month, month),
      ],
    });
  });
