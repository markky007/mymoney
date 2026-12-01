import { handle } from "@/lib/server/http";
import { changeCategory, listCategories } from "@/lib/server/categories";
export const GET = (request: Request) =>
  handle(request, (env) => listCategories(env.DB));
export const POST = (request: Request) =>
  handle(request, (env, input, key) =>
    changeCategory(env.DB, key, "create", `category-${key}`, input),
  );
