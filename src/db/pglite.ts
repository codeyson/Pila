import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite, type Transaction } from "@electric-sql/pglite";
import type { Db } from "./db";

const migrationsDir = join(process.cwd(), "supabase", "migrations");

function wrap(pg: PGlite | Transaction): Db {
  return {
    async query<T>(text: string, params: unknown[] = []) {
      return (await pg.query<T>(text, params)).rows;
    },
    async transaction<T>(fn: (tx: Db) => Promise<T>) {
      if (!("transaction" in pg)) return fn(wrap(pg));
      return pg.transaction((tx) => fn(wrap(tx)));
    },
  };
}

/** A fresh in-memory Postgres with every migration applied. For tests. */
export async function createTestDb(): Promise<Db> {
  const pg = await PGlite.create();
  for (const file of readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort()) {
    await pg.exec(readFileSync(join(migrationsDir, file), "utf8"));
  }
  return wrap(pg);
}
