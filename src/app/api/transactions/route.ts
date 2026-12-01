import { handle } from "@/lib/server/http";
import { listEntries, saveEntry } from "@/lib/server/transactions";
export const GET = (request: Request) =>
  handle(request, (env) =>
    listEntries(env.DB, new URL(request.url).searchParams),
  );
export const POST = (request: Request) =>
  handle(request, (env, input, key) =>
    saveEntry(env.DB, key, `entry-${key}`, input),
  );
