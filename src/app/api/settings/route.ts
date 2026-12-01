import { getCloudflareContext } from "@opennextjs/cloudflare";
import { accessConfig, verifyAccess } from "@/lib/server/access";
import { requireSameOrigin } from "@/lib/server/guard";
import { MutationConflict } from "@/lib/server/mutations";
import { readSettings, updateDefaultSalary } from "@/lib/server/settings";
import type { ApiErrorCode } from "@/lib/domain/contracts";
import { assertSatang } from "@/lib/domain/money";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "private, no-store" };

function failure(code: ApiErrorCode, message: string, status: number) {
  return Response.json(
    { ok: false, error: { code, message } },
    { status, headers: noStore },
  );
}

export async function GET(request: Request) {
  const { env } = getCloudflareContext();
  try {
    await verifyAccess(
      request.headers.get("Cf-Access-Jwt-Assertion"),
      accessConfig(env),
    );
  } catch {
    return failure("UNAUTHORIZED", "กรุณาเข้าสู่ระบบ", 401);
  }
  try {
    return Response.json(
      { ok: true, data: await readSettings(env.DB) },
      { headers: noStore },
    );
  } catch {
    return failure("INTERNAL", "โหลดการตั้งค่าไม่สำเร็จ", 500);
  }
}

export async function PUT(request: Request) {
  const { env } = getCloudflareContext();
  try {
    await verifyAccess(
      request.headers.get("Cf-Access-Jwt-Assertion"),
      accessConfig(env),
    );
  } catch {
    return failure("UNAUTHORIZED", "กรุณาเข้าสู่ระบบ", 401);
  }
  try {
    requireSameOrigin(request, env.APP_ORIGIN);
  } catch {
    return failure("FORBIDDEN", "คำขอบันทึกไม่ได้รับอนุญาต", 403);
  }
  let defaultSalarySatang: number;
  const key = request.headers.get("Idempotency-Key") ?? "";
  try {
    if (!/^[A-Za-z0-9_-]{16,128}$/.test(key))
      throw new TypeError("กรุณาระบุ mutation key ที่ถูกต้อง");
    const input: unknown = await request.json();
    if (!input || typeof input !== "object" || Array.isArray(input))
      throw new TypeError("ข้อมูลการตั้งค่าไม่ถูกต้อง");
    const fields = input as Record<string, unknown>;
    if (
      Object.keys(fields).length !== 1 ||
      typeof fields.defaultSalarySatang !== "number"
    ) {
      throw new TypeError("แก้ไขได้เฉพาะ defaultSalarySatang ในหน่วยสตางค์");
    }
    defaultSalarySatang = assertSatang(fields.defaultSalarySatang);
  } catch (error) {
    return failure(
      "VALIDATION",
      error instanceof SyntaxError
        ? "JSON ไม่ถูกต้อง"
        : (error as Error).message,
      400,
    );
  }
  try {
    const data = await updateDefaultSalary(env.DB, key, defaultSalarySatang);
    return Response.json({ ok: true, data }, { headers: noStore });
  } catch (error) {
    if (error instanceof MutationConflict)
      return failure(
        "CONFLICT",
        "คำขอนี้เคยใช้บันทึกข้อมูลอื่นแล้ว กรุณาใช้ key ใหม่",
        409,
      );
    return failure(
      "INTERNAL",
      "บันทึกการตั้งค่าไม่สำเร็จ กรุณาลองอีกครั้งด้วย key เดิม",
      500,
    );
  }
}
