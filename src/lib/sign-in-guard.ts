import type { Db } from "@/db/db";

/** After this many wrong tries in a row, sign-in is refused for LOCK_MS. */
export const MAX_FAILURES = 5;
export const LOCK_MS = 15 * 60 * 1000;
/** Staff and Owner sessions stop working after this long. */
export const SESSION_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Limits guessing of PINs and passwords: MAX_FAILURES wrong tries lock the key
 * for LOCK_MS. A right answer clears the count.
 */
export function createSignInGuard(db: Db, now: () => Date) {
  return {
    async isLocked(key: string): Promise<boolean> {
      const [row] = await db.query<{ locked_until: Date | null }>(
        `select locked_until from sign_in_failure where key = $1`,
        [key],
      );
      return !!row?.locked_until && new Date(row.locked_until) > now();
    },

    async recordFailure(key: string): Promise<void> {
      const at = now();
      await db.query(
        `insert into sign_in_failure (key, failures) values ($1, 1)
         on conflict (key) do update set
           failures = sign_in_failure.failures + 1,
           locked_until = null`,
        [key],
      );
      await db.query(
        `update sign_in_failure set locked_until = $2, failures = 0 where key = $1 and failures >= $3`,
        [key, new Date(at.getTime() + LOCK_MS), MAX_FAILURES],
      );
    },

    async clear(key: string): Promise<void> {
      await db.query(`delete from sign_in_failure where key = $1`, [key]);
    },
  };
}

export type SignInResult<T> = ({ kind: "ok"; token: string } & T) | { kind: "wrong" } | { kind: "locked" };
