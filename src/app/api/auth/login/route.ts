import { getCloudflareContext } from "@opennextjs/cloudflare";
import {
  createSessionToken,
  passwordMatches,
  requestOrigin,
  safeNextPath,
  sessionCookieHeader,
  sessionSecrets,
} from "@/lib/server/access";
import { requireSameOrigin } from "@/lib/server/guard";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  const { env } = getCloudflareContext();
  try {
    requireSameOrigin(request, requestOrigin(request, env.APP_ORIGIN));
  } catch {
    return Response.json(
      {
        ok: false,
        error: { code: "FORBIDDEN", message: "คำขอบันทึกไม่ได้รับอนุญาต" },
      },
      { status: 403, headers },
    );
  }

  let password = "";
  let next = "/";
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new TypeError("ข้อมูลไม่ถูกต้อง");
    }
    const fields = body as Record<string, unknown>;
    if (typeof fields.password !== "string" || !fields.password) {
      throw new TypeError("กรุณากรอกรหัสผ่าน");
    }
    password = fields.password;
    if (typeof fields.next === "string") next = safeNextPath(fields.next);
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: {
          code: "VALIDATION",
          message:
            error instanceof SyntaxError
              ? "JSON ไม่ถูกต้อง"
              : (error as Error).message,
        },
      },
      { status: 400, headers },
    );
  }

  try {
    const secrets = sessionSecrets(env);
    if (!(await passwordMatches(password, secrets.password))) {
      return Response.json(
        {
          ok: false,
          error: { code: "UNAUTHORIZED", message: "รหัสผ่านไม่ถูกต้อง" },
        },
        { status: 401, headers },
      );
    }
    const token = await createSessionToken(secrets.secret);
    return Response.json(
      { ok: true, data: { next } },
      {
        headers: {
          ...headers,
          "Set-Cookie": sessionCookieHeader(token, env.APP_ORIGIN),
        },
      },
    );
  } catch {
    return Response.json(
      {
        ok: false,
        error: {
          code: "INTERNAL",
          message: "เข้าสู่ระบบไม่สำเร็จ กรุณาลองอีกครั้ง",
        },
      },
      { status: 500, headers },
    );
  }
}
