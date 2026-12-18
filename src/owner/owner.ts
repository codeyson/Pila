import type { Db } from "@/db/db";
import { hashSecret, newSessionToken, secretMatches } from "@/lib/secret-hash";
import { createSignInGuard, SESSION_MS, type SignInResult } from "@/lib/sign-in-guard";

/**
 * Owner login (see CONTEXT.md): one email and password per Business, set by
 * the Pila team. Signing in creates an Owner session, kept in a cookie.
 * Too many wrong passwords lock sign-in for a while; sessions last 30 days.
 */
export interface Owners {
  /** Sets the Owner's email and password, and signs out their old sessions. */
  setOwner(businessSlug: string, email: string, password: string): Promise<void>;
  signIn(email: string, password: string): Promise<SignInResult<{ businessSlug: string }>>;
  businessFor(sessionToken: string): Promise<string | null>;
  signOut(sessionToken: string): Promise<void>;
}

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function createOwners({ db, now = () => new Date() }: { db: Db; now?: () => Date }): Owners {
  const guard = createSignInGuard(db, now);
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
      const normalized = normalizeEmail(email);
      const key = `owner:${normalized}`;
      if (await guard.isLocked(key)) return { kind: "locked" };
      const [business] = await db.query<{ id: string; slug: string; owner_password_hash: string | null }>(
        `select id, slug, owner_password_hash from business where owner_email = $1`,
        [normalized],
      );
      if (!business?.owner_password_hash || !(await secretMatches(password, business.owner_password_hash))) {
        // Unknown emails count too, so the answer doesn't reveal which emails exist.
        await guard.recordFailure(key);
        return { kind: "wrong" };
      }
      await guard.clear(key);
      const token = newSessionToken();
      await db.query(`insert into owner_session (token, business_id, created_at) values ($1, $2, $3)`, [
        token,
        business.id,
        now(),
      ]);
      return { kind: "ok", token, businessSlug: business.slug };
    },

    async businessFor(sessionToken) {
      const [row] = await db.query<{ slug: string }>(
        `select b.slug from owner_session s join business b on b.id = s.business_id
          where s.token = $1 and s.created_at > $2`,
        [sessionToken, new Date(now().getTime() - SESSION_MS)],
      );
      return row?.slug ?? null;
    },

    async signOut(sessionToken) {
      await db.query(`delete from owner_session where token = $1`, [sessionToken]);
    },
  };
}
