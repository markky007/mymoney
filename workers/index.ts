import handler from "../.open-next/worker.js";
import type { ExecutionContext } from "@cloudflare/workers-types";
import { accessConfig, verifyAccess } from "../src/lib/server/access";

const worker = {
  async fetch(request: Request, env: CloudflareEnv, context: ExecutionContext) {
    try {
      await verifyAccess(request.headers.get("Cf-Access-Jwt-Assertion"), accessConfig(env));
    } catch {
      return Response.json({ ok: false, error: { code: "UNAUTHORIZED", message: "กรุณาเข้าสู่ระบบ" } },
        { status: 401, headers: { "Cache-Control": "no-store" } });
    }
    const result = await handler.fetch(request, env, context);
    const response = new Response(result.body, result);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  },
};

export default worker;
