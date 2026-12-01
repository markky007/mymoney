import { getCloudflareContext } from "@opennextjs/cloudflare";
import { accessConfig, verifyAccess } from "@/lib/server/access";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { env } = getCloudflareContext();
  try {
    await verifyAccess(
      request.headers.get("Cf-Access-Jwt-Assertion"),
      accessConfig(env),
    );
  } catch {
    return Response.json(
      {
        ok: false,
        error: { code: "UNAUTHORIZED", message: "กรุณาเข้าสู่ระบบ" },
      },
      { status: 401 },
    );
  }
  await env.DB.prepare("SELECT 1 AS healthy").first();
  return Response.json(
    { ok: true, data: { database: "ready" } },
    { headers: { "Cache-Control": "no-store" } },
  );
}
