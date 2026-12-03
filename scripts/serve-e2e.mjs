// Test-only proxy: signs synthetic sessions outside the application and serves compiled Worker assets.
import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { SignJWT } from "jose";

const origin = "http://127.0.0.1:3100";
const sessionSecret = "e2e-session-secret-at-least-32-chars!!";
const assetRoot = resolve(".open-next/assets");
const types = {
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};
const runtime = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    scriptPath: ".wrangler/bundle/index.js",
    compatibilityDate: "2026-11-30",
    compatibilityFlags: ["nodejs_compat"],
    d1Databases: ["DB"],
    bindings: {
      AUTH_PASSWORD: "e2e-password",
      SESSION_SECRET: sessionSecret,
      APP_ORIGIN: origin,
    },
    serviceBindings: {
      ASSETS: async (request) => {
        const path = resolve(
          assetRoot,
          `.${decodeURIComponent(new URL(request.url).pathname)}`,
        );
        if (!path.startsWith(assetRoot + sep))
          return new Response("Not found", { status: 404 });
        try {
          return new Response(await readFile(path), {
            headers: {
              "Content-Type":
                types[extname(path)] ?? "application/octet-stream",
            },
          });
        } catch {
          return new Response("Not found", { status: 404 });
        }
      },
    },
  }),
);
const db = await runtime.getD1Database("DB");
for (const file of (await readdir("drizzle"))
  .filter((file) => file.endsWith(".sql"))
  .sort()) {
  for (const sql of (await readFile(`drizzle/${file}`, "utf8")).split(
    "--> statement-breakpoint",
  ))
    if (sql.trim()) await db.prepare(sql).run();
}
const token = await new SignJWT({})
  .setProtectedHeader({ alg: "HS256" })
  .setSubject("owner")
  .setIssuedAt()
  .setExpirationTime("1h")
  .sign(new TextEncoder().encode(sessionSecret));
const server = createServer(async (incoming, outgoing) => {
  if (incoming.url === "/__test/ready") {
    outgoing.end("ready");
    return;
  }
  try {
    const headers = new Headers();
    for (const [name, value] of Object.entries(incoming.headers))
      if (value)
        headers.set(name, Array.isArray(value) ? value.join(",") : value);
    if (headers.get("x-test-session") !== "off") {
      const existing = headers.get("cookie");
      const session = `mymoney_session=${encodeURIComponent(token)}`;
      headers.set("cookie", existing ? `${existing}; ${session}` : session);
    }
    headers.delete("x-test-session");
    const chunks = [];
    for await (const chunk of incoming) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    const response = await runtime.dispatchFetch(`${origin}${incoming.url}`, {
      method: incoming.method,
      headers,
      redirect: "manual",
      ...(body.length ? { body } : {}),
    });
    const responseHeaders = Object.fromEntries(response.headers);
    // Node's writeHead rejects null bodies on redirects; pass through status/headers as-is.
    outgoing.writeHead(response.status, responseHeaders);
    outgoing.end(
      response.status === 301 ||
        response.status === 302 ||
        response.status === 303 ||
        response.status === 307 ||
        response.status === 308
        ? undefined
        : Buffer.from(await response.arrayBuffer()),
    );
  } catch (error) {
    console.error(error);
    outgoing.writeHead(500);
    outgoing.end("Test proxy failed");
  }
});
server.listen(3100, "127.0.0.1", () =>
  console.log("Worker E2E ready at " + origin),
);
async function stop() {
  server.close();
  await runtime.dispose();
  process.exit(0);
}
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
