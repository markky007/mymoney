import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle } from "drizzle-orm/d1";

export function getDatabase() {
  return drizzle(getCloudflareContext().env.DB);
}
