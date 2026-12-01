import { handle } from "@/lib/server/http";
import { deleteEntry, saveEntry } from "@/lib/server/transactions";
type Context = { params: Promise<{ id: string }> };
export const PUT = (request: Request, context: Context) =>
  handle(request, async (env, input, key) =>
    saveEntry(env.DB, key, (await context.params).id, input, true),
  );
export const DELETE = (request: Request, context: Context) =>
  handle(request, async (env, input, key) =>
    deleteEntry(env.DB, key, (await context.params).id),
  );
