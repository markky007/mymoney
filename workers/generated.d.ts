declare module "*.open-next/worker.js" {
  const handler: {
    fetch(
      request: Request,
      env: CloudflareEnv,
      context: import("@cloudflare/workers-types").ExecutionContext,
    ): Promise<Response>;
  };
  export default handler;
}
