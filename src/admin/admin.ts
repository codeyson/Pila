import { createHash, timingSafeEqual } from "node:crypto";
import type { Db } from "@/db/db";
import { hashSecret, newSessionToken } from "@/lib/secret-hash";
import { createSignInGuard, SESSION_MS, type SignInResult } from "@/lib/sign-in-guard";
import { accessOn, paidUntilAfterPayment, type Access } from "@/queue/access";
import { dayIn } from "@/queue/day";

/**
 * The Pila team's Admin page (see CONTEXT.md): one admin password from the
 * environment, with the same lockout and session length as Owner sign-in.
 * Lists every Business, Approves them, and marks GCash payments.
 */

export interface AdminBusiness {
  slug: string;
  name: string;
  ownerEmail: string | null;
  ownerMobile: string | null;
  signedUpAt: Date | null;
  approved: boolean;
  trialEndsOn: string | null;
  paidUntil: string | null;
  access: Access;
}

export interface Admin {
  signIn(password: string): Promise<SignInResult<object>>;
  isSignedIn(sessionToken: string): Promise<boolean>;
  signOut(sessionToken: string): Promise<void>;
  /** Newest signups first. */
  listBusinesses(): Promise<AdminBusiness[]>;
  /** Approve (SMS on) or un-Approve (SMS off). */
  setApproved(slug: string, approved: boolean): Promise<{ kind: "ok" | "business_not_found" }>;
  /** Records a GCash payment: 30 more days from the later of today and the current end date. */
  markPaid(slug: string): Promise<{ kind: "ok"; paidUntil: string } | { kind: "business_not_found" }>;
  /** Sets a new Owner password (for a forgotten one) and signs out the Owner's old sessions. */
  resetOwnerPassword(slug: string, password: string): Promise<{ kind: "ok" | "too_short" | "no_owner" | "business_not_found" }>;
  /** Deletes a Business and everything in it, at the Owner's request. `confirmSlug` must repeat the Slug. */
  deleteBusiness(slug: string, confirmSlug: string): Promise<{ kind: "ok" | "not_confirmed" | "business_not_found" }>;
}

const GUARD_KEY = "admin";

function sameSecret(a: string, b: string): boolean {
  const digest = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(digest(a), digest(b));
}

interface BusinessRow {
  id: string;
  slug: string;
  name: string;
  timezone: string;
  owner_email: string | null;
  owner_mobile: string | null;
  signed_up_at: Date | null;
  approved: boolean;
  trial_ends_on: string | null;
  paid_until: string | null;
}

const BUSINESS_COLUMNS = `id, slug, name, timezone, owner_email, owner_mobile, signed_up_at, approved,
  to_char(trial_ends_on, 'YYYY-MM-DD') as trial_ends_on, to_char(paid_until, 'YYYY-MM-DD') as paid_until`;

export function createAdmin({
  db,
  password,
  now = () => new Date(),
}: {
  db: Db;
  /** The admin password. Without one, nobody can sign in. */
  password: string | undefined;
  now?: () => Date;
}): Admin {
  const guard = createSignInGuard(db, now);

  async function find(slug: string) {
    const [row] = await db.query<BusinessRow>(`select ${BUSINESS_COLUMNS} from business where slug = $1`, [slug]);
    return row ?? null;
  }

  return {
    async signIn(attempt) {
      if (await guard.isLocked(GUARD_KEY)) return { kind: "locked" };
      if (!password || !sameSecret(attempt, password)) {
        await guard.recordFailure(GUARD_KEY);
        return { kind: "wrong" };
      }
      await guard.clear(GUARD_KEY);
      const token = newSessionToken();
      await db.query(`insert into admin_session (token, created_at) values ($1, $2)`, [token, now()]);
      return { kind: "ok", token };
    },

    async isSignedIn(sessionToken) {
      if (!password) return false;
      const rows = await db.query(`select 1 from admin_session where token = $1 and created_at > $2`, [
        sessionToken,
        new Date(now().getTime() - SESSION_MS),
      ]);
      return rows.length > 0;
    },

    async signOut(sessionToken) {
      await db.query(`delete from admin_session where token = $1`, [sessionToken]);
    },

    async listBusinesses() {
      const rows = await db.query<BusinessRow>(
        `select ${BUSINESS_COLUMNS} from business order by signed_up_at desc nulls last, created_at desc`,
      );
      return rows.map((r) => ({
        slug: r.slug,
        name: r.name,
        ownerEmail: r.owner_email,
        ownerMobile: r.owner_mobile,
        signedUpAt: r.signed_up_at,
        approved: r.approved,
        trialEndsOn: r.trial_ends_on,
        paidUntil: r.paid_until,
        access: accessOn({ trialEndsOn: r.trial_ends_on, paidUntil: r.paid_until }, dayIn(r.timezone, now())),
      }));
    },

    async setApproved(slug, approved) {
      const rows = await db.query(`update business set approved = $2 where slug = $1 returning id`, [slug, approved]);
      return { kind: rows.length ? "ok" : "business_not_found" };
    },

    async markPaid(slug) {
      const business = await find(slug);
      if (!business) return { kind: "business_not_found" };
      const paidUntil = paidUntilAfterPayment(
        { trialEndsOn: business.trial_ends_on, paidUntil: business.paid_until },
        dayIn(business.timezone, now()),
      );
      await db.query(`update business set paid_until = $2 where id = $1`, [business.id, paidUntil]);
      return { kind: "ok", paidUntil };
    },

    async resetOwnerPassword(slug, newPassword) {
      if (newPassword.length < 8) return { kind: "too_short" };
      const business = await find(slug);
      if (!business) return { kind: "business_not_found" };
      if (!business.owner_email) return { kind: "no_owner" };
      const hash = await hashSecret(newPassword);
      await db.transaction(async (tx) => {
        await tx.query(`update business set owner_password_hash = $2 where id = $1`, [business.id, hash]);
        await tx.query(`delete from owner_session where business_id = $1`, [business.id]);
      });
      // A locked-out Owner can sign in with the new password right away.
      await guard.clear(`owner:${business.owner_email}`);
      return { kind: "ok" };
    },

    async deleteBusiness(slug, confirmSlug) {
      if (confirmSlug.trim() !== slug) return { kind: "not_confirmed" };
      const business = await find(slug);
      if (!business) return { kind: "business_not_found" };
      // Queue days, Tickets, sessions and old Slugs go with it (on delete cascade).
      await db.transaction(async (tx) => {
        await tx.query(`delete from business where id = $1`, [business.id]);
        await tx.query(`delete from sign_in_failure where key = $1`, [`staff:${business.id}`]);
      });
      return { kind: "ok" };
    },
  };
}
