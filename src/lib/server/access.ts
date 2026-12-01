import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

export interface AccessConfig {
  issuer: string;
  audience: string;
  email: string;
}

export function accessConfig(
  env: Pick<
    CloudflareEnv,
    "ACCESS_TEAM_DOMAIN" | "ACCESS_AUDIENCE" | "ACCESS_ALLOWED_EMAIL"
  >,
): AccessConfig {
  const {
    ACCESS_TEAM_DOMAIN: issuer,
    ACCESS_AUDIENCE: audience,
    ACCESS_ALLOWED_EMAIL: email,
  } = env;
  if (
    !issuer ||
    !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer) ||
    !audience ||
    !email
  ) {
    throw new Error("Access configuration is missing or invalid");
  }
  return { issuer, audience, email };
}

const keySets = new Map<string, JWTVerifyGetKey>();
function remoteKeys(issuer: string): JWTVerifyGetKey {
  let keys = keySets.get(issuer);
  if (!keys) {
    keys = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
    keySets.set(issuer, keys);
  }
  return keys;
}

export async function verifyAccess(
  token: string | null,
  config: AccessConfig,
  keys?: JWTVerifyGetKey,
) {
  if (!token) throw new Error("Unauthorized");
  const { payload } = await jwtVerify(
    token,
    keys ?? remoteKeys(config.issuer),
    {
      algorithms: ["RS256"],
      issuer: config.issuer,
      audience: config.audience,
      requiredClaims: ["exp", "iat", "sub", "email"],
    },
  );
  if (
    typeof payload.email !== "string" ||
    payload.email.toLowerCase() !== config.email.toLowerCase() ||
    typeof payload.sub !== "string" ||
    !payload.sub
  )
    throw new Error("Unauthorized");
  return { subject: payload.sub, email: payload.email };
}

export function isLocalDevelopment(headers: Headers) {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.LOCAL_DEV_AUTH === "1" &&
    /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(headers.get("host") ?? "") &&
    !["forwarded", "cf-connecting-ip", "cf-ray", "cf-access-jwt-assertion"].some(
      (name) => headers.has(name),
    ) &&
    ["x-forwarded-host"].every(
      (name) => !headers.has(name) || headers.get(name) === headers.get("host"),
    )
  );
}

export async function authorizeAccess(headers: Headers, env: CloudflareEnv) {
  if (isLocalDevelopment(headers))
    return { subject: "local-development", email: "local@localhost" };
  return verifyAccess(headers.get("Cf-Access-Jwt-Assertion"), accessConfig(env));
}

export function requestOrigin(request: Request, configuredOrigin?: string) {
  return isLocalDevelopment(request.headers)
    ? `http://${request.headers.get("host")}`
    : configuredOrigin;
}
