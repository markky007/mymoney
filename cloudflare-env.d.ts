interface CloudflareEnv {
  DB: import("@cloudflare/workers-types").D1Database;
  AUTH_PASSWORD?: string;
  SESSION_SECRET?: string;
  APP_ORIGIN?: string;
}
