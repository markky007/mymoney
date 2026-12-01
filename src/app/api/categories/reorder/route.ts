import { handle } from "@/lib/server/http";
import { reorderCategories } from "@/lib/server/categories";
export const PUT = (request: Request) =>
  handle(request, (env, input, key) =>
    reorderCategories(env.DB, key, input.ids),
  );
