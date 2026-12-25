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

/** A migrated database, dumped once per test file; each test starts from its own copy. */
let migrated: Promise<Blob> | undefined;

async function dumpMigrated(): Promise<Blob> {
  const pg = await PGlite.create();
  for (const { sql } of listMigrations()) await pg.exec(sql);
  const dump = await pg.dumpDataDir("none");
  await pg.close();
  return dump;
}

/** A fresh in-memory Postgres with every migration applied. For tests. */
export async function createTestDb(): Promise<Db> {
  migrated ??= dumpMigrated();
  return toDb(await PGlite.create({ loadDataDir: await migrated }));
}
