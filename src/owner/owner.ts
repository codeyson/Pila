import type { Db } from "@/db/db";
import { hashSecret, newSessionToken, secretMatches } from "@/lib/secret-hash";

/**
 * Owner login (see CONTEXT.md): one email and password per Business, set by
 * the Pila team. Signing in creates an Owner session, kept in a cookie.
 */
export interface Owners {
  /** Sets the Owner's email and password, and signs out their old sessions. */
  setOwner(businessSlug: string, email: string, password: string): Promise<void>;
  signIn(email: string, password: string): Promise<{ token: string; businessSlug: string } | null>;
  businessFor(sessionToken: string): Promise<string | null>;
  signOut(sessionToken: string): Promise<void>;
}

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function createOwners({ db }: { db: Db }): Owners {
  return {
    async setOwner(businessSlug, email, password) {
      const normalized = normalizeEmail(email);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw new Error("That doesn't look like an email address.");
      if (password.length < 8) throw new Error("The password must be at least 8 characters.");
      const hash = await hashSecret(password);
      await db.transaction(async (tx) => {
        const [taken] = await tx.query<{ slug: string }>(
          `select slug from business where owner_email = $1 and slug <> $2`,
          [normalized, businessSlug],
        );
        if (taken) throw new Error(`${normalized} already owns ${taken.slug}.`);
        const [business] = await tx.query<{ id: string }>(
          `update business set owner_email = $2, owner_password_hash = $3 where slug = $1 returning id`,
          [businessSlug, normalized, hash],
        );
        if (!business) throw new Error(`No Business with slug "${businessSlug}".`);
        await tx.query(`delete from owner_session where business_id = $1`, [business.id]);
      });
    },

    async signIn(email, password) {
      const [business] = await db.query<{ id: string; slug: string; owner_password_hash: string | null }>(
        `select id, slug, owner_password_hash from business where owner_email = $1`,
        [normalizeEmail(email)],
      );
      if (!business?.owner_password_hash || !(await secretMatches(password, business.owner_password_hash))) {
        return null;
      }
      const token = newSessionToken();
      await db.query(`insert into owner_session (token, business_id) values ($1, $2)`, [token, business.id]);
      return { token, businessSlug: business.slug };
    },

    async businessFor(sessionToken) {
      const [row] = await db.query<{ slug: string }>(
        `select b.slug from owner_session s join business b on b.id = s.business_id where s.token = $1`,
        [sessionToken],
      );
      return row?.slug ?? null;
    },

    async signOut(sessionToken) {
      await db.query(`delete from owner_session where token = $1`, [sessionToken]);
    },
  };
}
