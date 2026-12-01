import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse, type NextRequest } from "next/server";
import { authorizeAccess } from "./lib/server/access";

export async function proxy(request: NextRequest) {
  try {
    await authorizeAccess(request.headers, getCloudflareContext().env);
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
