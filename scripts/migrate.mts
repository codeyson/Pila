// Applies every SQL file in supabase/migrations that hasn't run yet, in order.
// Usage: npm run db:migrate   (reads DATABASE_URL)
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getDb } from "@/db/postgres";

const db = getDb();
const dir = join(process.cwd(), "supabase", "migrations");

await db.query(`create table if not exists schema_migrations (
  name text primary key, applied_at timestamptz not null default now())`);
const done = new Set((await db.query<{ name: string }>(`select name from schema_migrations`)).map((r) => r.name));

for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  if (done.has(file)) continue;
  await db.transaction(async (tx) => {
    await tx.query(readFileSync(join(dir, file), "utf8"));
    await tx.query(`insert into schema_migrations (name) values ($1)`, [file]);
  });
  console.log(`Applied ${file}`);
}
console.log("Database is up to date.");
process.exit(0);
