import postgres from "postgres";
import type { Db } from "./db";

type Sql = postgres.Sql | postgres.TransactionSql;

function wrap(sql: Sql): Db {
  return {
    async query<T>(text: string, params: unknown[] = []) {
      return (await sql.unsafe(text, params as postgres.ParameterOrJSON<never>[])) as unknown as T[];
    },
    async transaction<T>(fn: (tx: Db) => Promise<T>) {
      if (!("begin" in sql)) return fn(wrap(sql)); // already inside a transaction
      return (await (sql as postgres.Sql).begin((tx) => fn(wrap(tx)))) as T;
    },
  };
}

let shared: Db | undefined;

/** The app's database, from DATABASE_URL (Supabase: use the pooled connection string). */
export function getDb(): Db {
  if (!shared) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set. See README.md.");
    // prepare: false keeps it compatible with Supabase's transaction pooler.
    shared = wrap(postgres(url, { prepare: false, onnotice: () => {} }));
  }
  return shared;
}
