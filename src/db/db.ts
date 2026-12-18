/**
 * The smallest database interface the app needs. Production talks to Supabase
 * Postgres through postgres.js; tests use an in-process PGlite. Both speak the
 * same SQL, so the Queue module never knows which one it has.
 */
export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T>;
}
