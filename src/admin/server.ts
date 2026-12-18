import "server-only";
import { cookies } from "next/headers";
import { getDb } from "@/db/postgres";
import { createAdmin, type Admin } from "./admin";

let admin: Admin | undefined;

/** Set ADMIN_PASSWORD in the hosting settings to open the Admin page. */
export function getAdmin(): Admin {
  admin ??= createAdmin({ db: getDb(), password: process.env.ADMIN_PASSWORD || undefined });
  return admin;
}

export const ADMIN_COOKIE = "pila_admin";

export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  return token ? getAdmin().isSignedIn(token) : false;
}
