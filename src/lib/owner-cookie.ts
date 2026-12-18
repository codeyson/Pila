import "server-only";
import { cookies } from "next/headers";
import { OWNER_COOKIE } from "@/owner/server";

/** Keeps the Owner signed in on this phone for 30 days. */
export async function setOwnerCookie(token: string) {
  (await cookies()).set(OWNER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}
