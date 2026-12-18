import { PGlite, type Transaction } from "@electric-sql/pglite";
import type { Db } from "./db";
import { listMigrations } from "./migrations";

function toDb(pg: PGlite | Transaction): Db {
  return {
    async query<T>(text: string, params: unknown[] = []) {
      return (await pg.query<T>(text, params)).rows;
    },
    async transaction<T>(fn: (tx: Db) => Promise<T>) {
      if (!("transaction" in pg)) return fn(toDb(pg));
      return pg.transaction((tx) => fn(toDb(tx)));
    },
  };
}

/** A fresh in-memory Postgres with every migration applied. For tests. */
export async function createTestDb(): Promise<Db> {
  const pg = await PGlite.create();
  for (const { sql } of listMigrations()) await pg.exec(sql);
  return toDb(pg);
}
