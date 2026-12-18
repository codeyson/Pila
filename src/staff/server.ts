import "server-only";
import { cookies } from "next/headers";
import { getDb } from "@/db/postgres";
import { createStaff, type Staff } from "./staff";

let staff: Staff | undefined;

export function getStaff(): Staff {
  staff ??= createStaff({ db: getDb() });
  return staff;
}

/** One cookie per Business, so a phone can be signed in to more than one shop. */
export const staffCookieName = (businessSlug: string) => `pila_staff_${businessSlug}`;

/** True when this request carries a valid Staff session for the Business. */
export async function isStaffOf(businessSlug: string): Promise<boolean> {
  const token = (await cookies()).get(staffCookieName(businessSlug))?.value;
  if (!token) return false;
  return (await getStaff().businessFor(token)) === businessSlug;
}
