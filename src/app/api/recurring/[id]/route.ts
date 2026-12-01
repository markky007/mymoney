import { handle } from "@/lib/server/http";
import { saveTemplate } from "@/lib/server/recurring";
export const PUT = (
  request: Request,
  context: { params: Promise<{ id: string }> },
) =>
  handle(request, async (env, input, key) =>
    saveTemplate(env.DB, key, (await context.params).id, input),
  );
