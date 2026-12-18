import "server-only";
import { cookies } from "next/headers";
import { getDb } from "@/db/postgres";
import { createOwners, type Owners } from "./owner";

let owners: Owners | undefined;

export function getOwners(): Owners {
  owners ??= createOwners({ db: getDb() });
  return owners;
}

export const OWNER_COOKIE = "pila_owner";

/** The slug of the Business the signed-in Owner runs, or null. */
export async function currentOwnerBusiness(): Promise<string | null> {
  const token = (await cookies()).get(OWNER_COOKIE)?.value;
  return token ? getOwners().businessFor(token) : null;
}
