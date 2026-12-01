import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse, type NextRequest } from "next/server";
import { accessConfig, verifyAccess } from "./lib/server/access";

export async function proxy(request: NextRequest) {
  try {
    await verifyAccess(
      request.headers.get("Cf-Access-Jwt-Assertion"),
      accessConfig(getCloudflareContext().env),
    );
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: { code: "UNAUTHORIZED", message: "กรุณาเข้าสู่ระบบ" },
      },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export const config = { matcher: "/:path*" };
