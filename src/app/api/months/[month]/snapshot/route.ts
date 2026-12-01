import { handle } from "@/lib/server/http";
import { readSnapshot, saveSnapshot } from "@/lib/server/snapshots";
type Context = { params: Promise<{ month: string }> };
export const GET = (request: Request, context: Context) =>
  handle(request, async (env) =>
    readSnapshot(env.DB, (await context.params).month),
  );
export const PUT = (request: Request, context: Context) =>
  handle(request, async (env, input, key) =>
    saveSnapshot(env.DB, key, (await context.params).month, input),
  );
