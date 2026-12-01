import { handle } from "@/lib/server/http";
import { changeCategory } from "@/lib/server/categories";
type Context = { params: Promise<{ id: string }> };
export const PUT = (request: Request, context: Context) =>
  handle(request, async (env, input, key) =>
    changeCategory(env.DB, key, "update", (await context.params).id, input),
  );
export const PATCH = (request: Request, context: Context) =>
  handle(request, async (env, input, key) => {
    if (input.action !== "archive")
      throw new TypeError("รองรับเฉพาะการเก็บถาวร");
    return changeCategory(
      env.DB,
      key,
      "archive",
      (await context.params).id,
      {},
    );
  });
export const DELETE = (request: Request, context: Context) =>
  handle(request, async (env, input, key) =>
    changeCategory(env.DB, key, "delete", (await context.params).id, input),
  );
