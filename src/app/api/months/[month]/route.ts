import { handle } from "@/lib/server/http";
import { monthlySummary } from "@/lib/server/summary";
export const GET = (
  request: Request,
  context: { params: Promise<{ month: string }> },
) =>
  handle(request, async (env) =>
    monthlySummary(env.DB, (await context.params).month),
  );
