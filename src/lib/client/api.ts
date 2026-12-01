import type { ApiResult } from "../domain/contracts";
export async function api<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    key?: string;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: options.method ?? "GET",
    signal: options.signal,
    cache: "no-store",
    headers: options.method
      ? {
          "Content-Type": "application/json",
          "Idempotency-Key": options.key ?? crypto.randomUUID(),
        }
      : {},
    ...(options.method ? { body: JSON.stringify(options.body ?? {}) } : {}),
  });
  let result: ApiResult<T>;
  try {
    result = await response.json();
  } catch {
    throw new Error(
      response.status === 401 || response.status === 403
        ? "กรุณาเข้าสู่ระบบผ่าน Cloudflare Access อีกครั้ง ข้อมูลที่กรอกยังอยู่"
        : "การเชื่อมต่อขัดข้อง ข้อมูลที่กรอกยังอยู่ กรุณาลองอีกครั้ง",
    );
  }
  if (!result.ok) throw new Error(result.error.message);
  return result.data;
}
export function decimal(satang: number) {
  return `${Math.floor(satang / 100)}.${String(satang % 100).padStart(2, "0")}`;
}
