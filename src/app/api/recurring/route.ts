import { handle } from "@/lib/server/http";
import { listTemplates, saveTemplate } from "@/lib/server/recurring";
export const GET = (request: Request) =>
  handle(request, (env) => listTemplates(env.DB));
export const POST = (request: Request) =>
  handle(request, (env, input, key) => saveTemplate(env.DB, key, null, input));
