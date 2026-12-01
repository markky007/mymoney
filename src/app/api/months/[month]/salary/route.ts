import { handle } from "@/lib/server/http";
import { saveSalary } from "@/lib/server/transactions";
export const PUT = (
  request: Request,
  context: { params: Promise<{ month: string }> },
) =>
  handle(request, async (env, input, key) =>
    saveSalary(env.DB, key, (await context.params).month, input.amountSatang),
  );
