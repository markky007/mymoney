import handler from "../.open-next/worker.js";
import type { ExecutionContext } from "@cloudflare/workers-types";
import {
  authorizeAccess,
  isPublicPath,
  unauthorizedResponse,
} from "../src/lib/server/access";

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
    const pathname = new URL(request.url).pathname;
    if (!isPublicPath(pathname)) {
      try {
        await authorizeAccess(request.headers, env);
      } catch {
        return unauthorizedResponse(request);
      }
    }
    const result = await handler.fetch(request, env, context);
    const response = new Response(result.body, result);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  },
};

export default worker;
