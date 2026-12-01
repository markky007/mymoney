import { getCloudflareContext } from "@opennextjs/cloudflare";
import { accessConfig, verifyAccess } from "./access";
import { requireSameOrigin } from "./guard";
import { MutationConflict } from "./mutations";
import type { ApiErrorCode } from "../domain/contracts";

export class OperationError extends Error {
  constructor(
    public code: ApiErrorCode,
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export const notFound = () =>
  new OperationError("NOT_FOUND", "ไม่พบข้อมูลนี้", 404);
export const conflict = (message: string) =>
  new OperationError("CONFLICT", message, 409);

export function objectInput(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new TypeError("ข้อมูลไม่ถูกต้อง");
  return value as Record<string, unknown>;
}

export async function handle(
  request: Request,
  operation: (
    env: CloudflareEnv,
    input: Record<string, unknown>,
    key: string,
  ) => Promise<unknown>,
) {
  const { env } = getCloudflareContext();
  const headers = { "Cache-Control": "private, no-store" };
  const fail = (code: ApiErrorCode, message: string, status: number) =>
    Response.json({ ok: false, error: { code, message } }, { status, headers });
  try {
    await verifyAccess(
      request.headers.get("Cf-Access-Jwt-Assertion"),
      accessConfig(env),
    );
  } catch {
    return fail("UNAUTHORIZED", "กรุณาเข้าสู่ระบบอีกครั้งเพื่อบันทึกต่อ", 401);
  }
  let input = {};
  const key = request.headers.get("Idempotency-Key") ?? "";
  if (request.method !== "GET") {
    try {
      requireSameOrigin(request, env.APP_ORIGIN);
    } catch {
      return fail("FORBIDDEN", "คำขอบันทึกไม่ได้รับอนุญาต", 403);
    }
    try {
      if (!/^[A-Za-z0-9_-]{16,128}$/.test(key))
        throw new TypeError("mutation key ไม่ถูกต้อง");
      input = objectInput(await request.json());
    } catch {
      return fail("VALIDATION", "JSON หรือ mutation key ไม่ถูกต้อง", 400);
    }
  }
  try {
    return Response.json(
      { ok: true, data: await operation(env, input, key) },
      { headers },
    );
  } catch (error) {
    if (error instanceof OperationError)
      return fail(error.code, error.message, error.status);
    if (error instanceof MutationConflict)
      return fail("CONFLICT", "คำขอนี้เคยใช้กับข้อมูลอื่นแล้ว", 409);
    if (error instanceof TypeError || error instanceof RangeError)
      return fail("VALIDATION", error.message, 400);
    if (
      /category kind is locked|category is archived|FOREIGN KEY constraint/.test(
        String(error),
      )
    )
      return fail(
        "CONFLICT",
        "หมวดถูกใช้งานหรือเก็บถาวรแล้ว กรุณาโหลดข้อมูลใหม่",
        409,
      );
    return fail(
      "INTERNAL",
      "ดำเนินการไม่สำเร็จ ข้อมูลที่กรอกยังอยู่ กรุณาลองอีกครั้ง",
      500,
    );
  }
}
