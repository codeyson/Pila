import type { Db } from "@/db/db";
import { hashSecret, newSessionToken, secretMatches } from "@/lib/secret-hash";
import { createSignInGuard, SESSION_MS, type SignInResult } from "@/lib/sign-in-guard";

/**
 * Staff access: one PIN per Business, shared by its Staff (see CONTEXT.md).
 * Signing in with the PIN creates a Staff session, kept in a cookie by the app.
 * Too many wrong PINs lock sign-in for a while; sessions last 30 days.
 */

export interface Staff {
  /** Sets the Staff PIN (6 to 8 digits) and signs out every Staff phone. */
  setPin(businessSlug: string, pin: string): Promise<void>;
  /** Returns a new session token when the PIN is right. */
  signIn(businessSlug: string, pin: string): Promise<SignInResult<object>>;
  /** The slug of the Business a session belongs to, or null if it isn't valid. */
  businessFor(sessionToken: string): Promise<string | null>;
  signOut(sessionToken: string): Promise<void>;
}

export function createStaff({ db, now = () => new Date() }: { db: Db; now?: () => Date }): Staff {
  const guard = createSignInGuard(db, now);
  return {
    async setPin(businessSlug, pin) {
      if (!/^\d{6,8}$/.test(pin)) throw new Error("The Staff PIN must be 6 to 8 digits.");
      const hash = await hashSecret(pin);
      await db.transaction(async (tx) => {
        const [business] = await tx.query<{ id: string }>(
          `update business set staff_pin_hash = $2 where slug = $1 returning id`,
          [businessSlug, hash],
        );
        if (!business) throw new Error(`No Business with slug "${businessSlug}".`);
        await tx.query(`delete from staff_session where business_id = $1`, [business.id]);
      });
    },

    async signIn(businessSlug, pin) {
      const [business] = await db.query<{ id: string; staff_pin_hash: string | null }>(
        `select id, staff_pin_hash from business where slug = $1`,
        [businessSlug],
      );
      if (!business?.staff_pin_hash) return { kind: "wrong" };
      const key = `staff:${business.id}`;
      if (await guard.isLocked(key)) return { kind: "locked" };
      if (!(await secretMatches(pin, business.staff_pin_hash))) {
        await guard.recordFailure(key);
        return { kind: "wrong" };
      }
      await guard.clear(key);
      const token = newSessionToken();
      await db.query(`insert into staff_session (token, business_id, created_at) values ($1, $2, $3)`, [
        token,
        business.id,
        now(),
      ]);
      return { kind: "ok", token };
    },

    async signOut(sessionToken) {
      await db.query(`delete from staff_session where token = $1`, [sessionToken]);
    },

    async businessFor(sessionToken) {
      const [row] = await db.query<{ slug: string }>(
        `select b.slug from staff_session s join business b on b.id = s.business_id
          where s.token = $1 and s.created_at > $2`,
        [sessionToken, new Date(now().getTime() - SESSION_MS)],
      );
      return row?.slug ?? null;
    },
  };
}
