export class MutationConflict extends Error {}
interface Receipt {
  operation: string;
  request_hash: string;
  response_json: string;
}
interface Mutation<T> {
  key: string;
  operation: string;
  requestHash: string;
  response: T;
  statements: D1PreparedStatement[];
}

export async function requestHash(canonicalPayload: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(canonicalPayload),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export async function commitMutation<T>(
  db: D1Database,
  mutation: Mutation<T>,
): Promise<T> {
  if (!/^[a-zA-Z0-9_-]{16,128}$/.test(mutation.key))
    throw new TypeError("Invalid mutation key");
  const read = () =>
    db
      .prepare(
        "SELECT operation, request_hash, response_json FROM mutation_receipts WHERE key = ?",
      )
      .bind(mutation.key)
      .first<Receipt>();
  const replay = (receipt: Receipt): T => {
    if (
      receipt.operation !== mutation.operation ||
      receipt.request_hash !== mutation.requestHash
    ) {
      throw new MutationConflict(
        "Mutation key already used for a different request",
      );
    }
    return JSON.parse(receipt.response_json) as T;
  };
  const existing = await read();
  if (existing) return replay(existing);
  const receipt = db
    .prepare(
      "INSERT INTO mutation_receipts (key, operation, request_hash, response_json, created_at) VALUES (?, ?, ?, ?, ?)",
    )
    .bind(
      mutation.key,
      mutation.operation,
      mutation.requestHash,
      JSON.stringify(mutation.response),
      new Date().toISOString(),
    );
  try {
    await db.batch([receipt, ...mutation.statements]);
    return mutation.response;
  } catch (error) {
    const winner = await read();
    if (winner) return replay(winner);
    throw error;
  }
}
import type {
  D1Database,
  D1PreparedStatement,
} from "@cloudflare/workers-types";
