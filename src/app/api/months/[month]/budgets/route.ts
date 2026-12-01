import { handle } from "@/lib/server/http";
import { saveBudgets } from "@/lib/server/summary";
export const PUT = (
  request: Request,
  context: { params: Promise<{ month: string }> },
) =>
  handle(request, async (env, input, key) =>
    saveBudgets(env.DB, key, (await context.params).month, input.rows),
  );
