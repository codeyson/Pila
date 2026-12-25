import "server-only";
import { cookies } from "next/headers";
import { getDb } from "@/db/postgres";
import { currentOwnerBusiness } from "@/owner/server";
import { createStaff, type Staff } from "./staff";

let staff: Staff | undefined;

export function getStaff(): Staff {
  staff ??= createStaff({ db: getDb() });
  return staff;
}

/** One cookie per Business, so a phone can be signed in to more than one shop. */
export const staffCookieName = (businessSlug: string) => `pila_staff_${businessSlug}`;

/**
 * The Staff session cookie this request carries for the Business, if any.
 * After a Slug rename the phone still holds the cookie named after the old
 * Slug, so every Staff cookie is checked.
 */
export async function staffCookieFor(businessSlug: string): Promise<{ name: string; token: string } | null> {
  const store = await cookies();
  const preferred = store.get(staffCookieName(businessSlug));
  const candidates = [
    ...(preferred ? [preferred] : []),
    ...store.getAll().filter((c) => c.name.startsWith("pila_staff_") && c.name !== preferred?.name),
  ];
  for (const cookie of candidates) {
    if ((await getStaff().businessFor(cookie.value)) === businessSlug) return { name: cookie.name, token: cookie.value };
  }
  return null;
}

/** Who may run the line: Staff signed in with the PIN, or the signed-in Owner, who sets that PIN anyway. */
export async function canRunLine(businessSlug: string): Promise<boolean> {
  return (await isStaffOf(businessSlug)) || (await currentOwnerBusiness()) === businessSlug;
}

/** True when this request carries a valid Staff session for the Business. */
export async function isStaffOf(businessSlug: string): Promise<boolean> {
  return (await staffCookieFor(businessSlug)) !== null;
}
