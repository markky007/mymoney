import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse, type NextRequest } from "next/server";
import {
  authorizeAccess,
  isPublicPath,
  unauthorizedResponse,
} from "./lib/server/access";

export async function proxy(request: NextRequest) {
  if (isPublicPath(request.nextUrl.pathname)) {
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  try {
    await authorizeAccess(request.headers, getCloudflareContext().env);
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch {
    const response = unauthorizedResponse(request);
    if (response.status === 302) {
      return NextResponse.redirect(
        new URL(response.headers.get("Location")!, request.url),
        302,
      );
    }
    return new NextResponse(response.body, {
      status: response.status,
      headers: response.headers,
    });
  }
}

export const config = { matcher: "/:path*" };
