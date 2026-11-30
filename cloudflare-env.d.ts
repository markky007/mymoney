interface CloudflareEnv {
  DB: import("@cloudflare/workers-types").D1Database;
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUDIENCE?: string;
  ACCESS_ALLOWED_EMAIL?: string;
  APP_ORIGIN?: string;
}
