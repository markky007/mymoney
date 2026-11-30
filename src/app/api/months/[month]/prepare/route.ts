import { handle } from "@/lib/server/http";
import { prepareMonth } from "@/lib/server/months";
export const POST = (request: Request, context: { params: Promise<{ month: string }> }) => handle(request, async (env, input, key) => prepareMonth(env.DB, key, (await context.params).month));
