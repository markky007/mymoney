import handler from "../.open-next/worker.js";
import type { ExecutionContext } from "@cloudflare/workers-types";
import { accessConfig, verifyAccess } from "../src/lib/server/access";

import { prepareMonth } from "../src/lib/server/months";
import { generateRecurring } from "../src/lib/server/recurring";
import { bangkokToday, monthOf } from "../src/lib/domain/calendar";

const worker = {
  async scheduled(event: { scheduledTime: number }, env: CloudflareEnv) {
    const month = monthOf(bangkokToday(new Date(event.scheduledTime)));
    await prepareMonth(env.DB, `cron-prepare-${month}`, month);
    await generateRecurring(env.DB, month);
  },
  async fetch(request: Request, env: CloudflareEnv, context: ExecutionContext) {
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
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }
    const result = await handler.fetch(request, env, context);
    const response = new Response(result.body, result);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  },
};

export default worker;
