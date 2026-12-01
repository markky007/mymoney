import { getCloudflareContext } from "@opennextjs/cloudflare";
import { headers } from "next/headers";
import { accessConfig, verifyAccess } from "./access";

export async function requireAccess() {
  return verifyAccess(
    (await headers()).get("Cf-Access-Jwt-Assertion"),
    accessConfig(getCloudflareContext().env),
  );
}

export function requireSameOrigin(
  request: Request,
  configuredOrigin: string | undefined,
) {
  if (
    !configuredOrigin ||
    request.headers.get("Origin") !== new URL(configuredOrigin).origin
  ) {
    throw new Error("Forbidden origin");
  }
  if (
    request.headers
      .get("Content-Type")
      ?.split(";", 1)[0]
      .trim()
      .toLowerCase() !== "application/json"
  ) {
    throw new Error("JSON required");
  }
}
