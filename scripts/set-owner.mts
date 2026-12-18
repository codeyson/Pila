// Sets a Business's Owner login (email + password) and signs out old sessions.
// Usage: npm run set-owner -- <slug> <email> <password>
import { getDb } from "@/db/postgres";
import { createOwners } from "@/owner/owner";

const [slug, email, password] = process.argv.slice(2);
if (!slug || !email || !password) {
  console.error("Usage: npm run set-owner -- <slug> <email> <password>");
  process.exit(1);
}
try {
  await createOwners({ db: getDb() }).setOwner(slug, email, password);
  const base = process.env.PUBLIC_BASE_URL ?? "http://localhost:3000";
  console.log(`Owner login for ${slug} set. Sign in at ${base}/owner`);
  process.exit(0);
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
