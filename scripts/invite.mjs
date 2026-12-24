// Usage: npm run invite -- mars     Prints a one-time path where that person sets a password.
import { createHash, randomBytes } from "node:crypto";
import { client } from "./client.mjs";
const token = randomBytes(24).toString("base64url");
const { rowCount } = await client.query(
  "insert into invites (token_hash, user_id, expires_at) select $1, id, now() + interval '7 days' from users where username = $2 and active",
  [createHash("sha256").update(token).digest("hex"), process.argv[2] ?? ""]);
await client.end();
if (!rowCount) { console.error("No active user with that username."); process.exit(1); }
console.log(`/invite/${token}`);
