import postgres from "postgres";
import type { Db } from "./db";

type Sql = postgres.Sql | postgres.TransactionSql;

function toDb(sql: Sql): Db {
  return {
    async query<T>(text: string, params: unknown[] = []) {
      return (await sql.unsafe(text, params as postgres.ParameterOrJSON<never>[])) as unknown as T[];
    },
    async transaction<T>(fn: (tx: Db) => Promise<T>) {
      if (!("begin" in sql)) return fn(toDb(sql)); // already inside a transaction
      return (await (sql as postgres.Sql).begin((tx) => fn(toDb(tx)))) as T;
    },
  };
}

let sharedDb: Db | undefined;

/** The app's database, from DATABASE_URL (Supabase: use the pooled connection string). */
export function getDb(): Db {
  if (!sharedDb) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set. See README.md.");
    sharedDb = toDb(
      postgres(url, {
        // Supabase's transaction pooler has no named prepared statements.
        prepare: false,
        // Before Supavisor 2.10 it also never answers a query sent while another is still
        // running on the same connection, which hung every page on a busy server.
        max_pipeline: 1,
        // Seconds. If the pooler goes silent anyway, fail and reconnect instead of hanging.
        query_timeout: 15,
        onnotice: () => {},
      }),
    );
  }
  return sharedDb;
}
