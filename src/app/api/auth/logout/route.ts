import { getCloudflareContext } from "@opennextjs/cloudflare";
import {
  clearSessionCookieHeader,
  requestOrigin,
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
  return Response.json(
    { ok: true, data: { loggedOut: true } },
    {
      headers: {
        ...headers,
        "Set-Cookie": clearSessionCookieHeader(env.APP_ORIGIN),
      },
    },
  );
}
