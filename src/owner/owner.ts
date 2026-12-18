import type { Db } from "@/db/db";
import { hashSecret, newSessionToken, secretMatches } from "@/lib/secret-hash";
import { createSignInGuard, SESSION_MS, type SignInResult } from "@/lib/sign-in-guard";
import { dayIn } from "@/queue/day";
import { normalizePhMobile } from "@/queue/phone";
import { addDays, TRIAL_DAYS } from "@/queue/access";
import { isValidSlug, slugInUse, suggestSlug } from "@/queue/slug";

/**
 * Owner login (see CONTEXT.md): one email and password per Business, chosen at
 * Signup (or set by the Pila team for Businesses made by hand). Signing in
 * creates an Owner session, kept in a cookie.
 * Too many wrong passwords lock sign-in for a while; sessions last 30 days.
 */
export interface SignUpForm {
  businessName: string;
  email: string;
  password: string;
  mobile: string;
  slug: string;
  /** Who is signing up (their IP), for the signup limit. */
  deviceKey?: string;
}

export type SignUpField = "businessName" | "email" | "password" | "mobile" | "slug";

export type SignUpResult =
  | { kind: "ok"; token: string; businessSlug: string }
  | { kind: "invalid"; field: SignUpField; message: string }
  | { kind: "slug_taken"; suggestion: string }
  | { kind: "email_taken" }
  | { kind: "too_many" };

export interface Owners {
  /** Signup: creates a Business (in its Trial, not Approved) with its Owner, and signs the Owner in. */
  signUp(form: SignUpForm): Promise<SignUpResult>;
  /** A free Slug made from a business name, for the Signup form. */
  suggestSlug(businessName: string): Promise<string>;
  /** Sets the Owner's email and password, and signs out their old sessions. */
  setOwner(businessSlug: string, email: string, password: string): Promise<void>;
  signIn(email: string, password: string): Promise<SignInResult<{ businessSlug: string }>>;
  businessFor(sessionToken: string): Promise<string | null>;
  signOut(sessionToken: string): Promise<void>;
}

const normalizeEmail = (email: string) => email.trim().toLowerCase();
const looksLikeEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
export const MIN_PASSWORD = 8;
const TIMEZONE = "Asia/Manila";
/** At most this many signups per device per hour, to slow down bots. */
export const SIGNUPS_PER_HOUR = 3;

export function createOwners({ db, now = () => new Date() }: { db: Db; now?: () => Date }): Owners {
  const guard = createSignInGuard(db, now);
  async function newSession(db: Db, businessId: string) {
    const token = newSessionToken();
    await db.query(`insert into owner_session (token, business_id, created_at) values ($1, $2, $3)`, [
      token,
      businessId,
      now(),
    ]);
    return token;
  }

  return {
    async signUp(form) {
      const businessName = form.businessName.trim().replace(/\s+/g, " ");
      const email = normalizeEmail(form.email);
      const slug = form.slug.trim().toLowerCase();
      const mobile = normalizePhMobile(form.mobile);
      if (businessName.length < 2 || businessName.length > 80)
        return { kind: "invalid", field: "businessName", message: "Enter your business name (2 to 80 characters)." };
      if (!looksLikeEmail(email)) return { kind: "invalid", field: "email", message: "That doesn't look like an email address." };
      if (form.password.length < MIN_PASSWORD)
        return { kind: "invalid", field: "password", message: `Use at least ${MIN_PASSWORD} characters.` };
      if (!mobile) return { kind: "invalid", field: "mobile", message: "Enter a Philippine mobile number, like 0917 123 4567." };
      if (!isValidSlug(slug))
        return {
          kind: "invalid",
          field: "slug",
          message: "Use 3 to 40 lowercase letters, numbers and dashes, like juans-barbershop.",
        };

      if (form.deviceKey) {
        const key = `signup:${form.deviceKey}`;
        const hourAgo = new Date(now().getTime() - 60 * 60 * 1000);
        await db.query(`delete from signup_attempt where at <= $1`, [hourAgo]);
        const [{ count }] = await db.query<{ count: number }>(
          `select count(*)::int as count from signup_attempt where key = $1`,
          [key],
        );
        if (count >= SIGNUPS_PER_HOUR) return { kind: "too_many" };
        await db.query(`insert into signup_attempt (key, at) values ($1, $2)`, [key, now()]);
      }

      const hash = await hashSecret(form.password);
      const today = dayIn(TIMEZONE, now());
      return db.transaction(async (tx): Promise<SignUpResult> => {
        const [taken] = await tx.query(`select 1 from business where owner_email = $1`, [email]);
        if (taken) return { kind: "email_taken" };
        if (await slugInUse(tx, slug)) return { kind: "slug_taken", suggestion: await suggestSlug(tx, businessName) };
        const [business] = await tx.query<{ id: string }>(
          `insert into business
             (slug, name, timezone, owner_email, owner_password_hash, owner_mobile, approved, trial_ends_on, signed_up_at)
           values ($1, $2, $3, $4, $5, $6, false, $7, $8) returning id`,
          [slug, businessName, TIMEZONE, email, hash, mobile, addDays(today, TRIAL_DAYS), now()],
        );
        return { kind: "ok", token: await newSession(tx, business.id), businessSlug: slug };
      });
    },

    suggestSlug(businessName) {
      return suggestSlug(db, businessName);
    },

    async setOwner(businessSlug, email, password) {
      const normalized = normalizeEmail(email);
      if (!looksLikeEmail(normalized)) throw new Error("That doesn't look like an email address.");
      if (password.length < MIN_PASSWORD) throw new Error("The password must be at least 8 characters.");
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
      return { kind: "ok", token: await newSession(db, business.id), businessSlug: business.slug };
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
