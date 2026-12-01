import { handle } from "@/lib/server/http";
import { prepareMonth } from "@/lib/server/months";
import { generateRecurring } from "@/lib/server/recurring";
export const POST = (
  request: Request,
  context: { params: Promise<{ month: string }> },
) =>
  handle(request, async (env, input, key) => {
    const month = (await context.params).month;
    const result = await prepareMonth(env.DB, key, month);
    await generateRecurring(env.DB, month);
    return result;
  });
