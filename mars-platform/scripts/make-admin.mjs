// Usage: npm run make-admin -- someone@example.com   (the person signs up on the site first)
import { client } from "./env.mjs";
const email = process.argv[2]?.trim().toLowerCase();
if (!email) { console.error("Usage: npm run make-admin -- email"); process.exit(1); }
const { rowCount } = await client.query(`update "user" set role = 'admin' where email = $1`, [email]);
await client.end();
if (!rowCount) { console.error("No account with that email. Sign up on the site first."); process.exit(1); }
console.log(email, "is now an admin");
