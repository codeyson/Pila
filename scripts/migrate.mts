// Applies every SQL file in supabase/migrations that hasn't run yet, in order.
// Usage: npm run db:migrate   (reads DATABASE_URL)
import { listMigrations } from "@/db/migrations";
import { getDb } from "@/db/postgres";

const db = getDb();

await db.query(`create table if not exists schema_migrations (
  name text primary key, applied_at timestamptz not null default now())`);
const done = new Set((await db.query<{ name: string }>(`select name from schema_migrations`)).map((r) => r.name));

for (const { name, sql } of listMigrations()) {
  if (done.has(name)) continue;
  await db.transaction(async (tx) => {
    await tx.query(sql);
    await tx.query(`insert into schema_migrations (name) values ($1)`, [name]);
  });
  console.log(`Applied ${name}`);
}
console.log("Database is up to date.");
process.exit(0);
