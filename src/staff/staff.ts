import type { Db } from "@/db/db";
import { hashSecret, newSessionToken, secretMatches } from "@/lib/secret-hash";

/**
 * Staff access: one PIN per Business, shared by its Staff (see CONTEXT.md).
 * Signing in with the PIN creates a Staff session, kept in a cookie by the app.
 */


export interface Staff {
  /** Sets the Staff PIN (4 to 8 digits) and signs out every Staff phone. */
  setPin(businessSlug: string, pin: string): Promise<void>;
  /** Returns a new session token when the PIN is right, otherwise null. */
  signIn(businessSlug: string, pin: string): Promise<{ token: string } | null>;
  /** The slug of the Business a session belongs to, or null if it isn't valid. */
  businessFor(sessionToken: string): Promise<string | null>;
}

export function createStaff({ db }: { db: Db }): Staff {
  return {
    async setPin(businessSlug, pin) {
      if (!/^\d{4,8}$/.test(pin)) throw new Error("The Staff PIN must be 4 to 8 digits.");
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
      if (!business?.staff_pin_hash || !(await secretMatches(pin, business.staff_pin_hash))) return null;
      const token = newSessionToken();
      await db.query(`insert into staff_session (token, business_id) values ($1, $2)`, [token, business.id]);
      return { token };
    },

    async businessFor(sessionToken) {
      const [row] = await db.query<{ slug: string }>(
        `select b.slug from staff_session s join business b on b.id = s.business_id where s.token = $1`,
        [sessionToken],
      );
      return row?.slug ?? null;
    },
  };
}
