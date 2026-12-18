"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getQueue } from "@/queue/server";
import { getStaff } from "@/staff/server";
import { currentOwnerBusiness, getOwners, OWNER_COOKIE } from "@/owner/server";

/** `value` echoes what was typed, because React resets the form after each submit. */
export type FormState = { error: string | null; ok: string | null; value?: string };

export async function signInOwner(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "");
  const session = await getOwners().signIn(email, String(formData.get("password") ?? ""));
  if (session.kind === "locked") {
    return { error: "Too many wrong tries. Wait 15 minutes, then try again.", ok: null, value: email };
  }
  if (session.kind === "wrong") return { error: "That email and password don't match.", ok: null, value: email };
  (await cookies()).set(OWNER_COOKIE, session.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect(`/owner/${encodeURIComponent(session.businessSlug)}`);
}

export async function signOutOwner() {
  const store = await cookies();
  const token = store.get(OWNER_COOKIE)?.value;
  if (token) await getOwners().signOut(token);
  store.delete(OWNER_COOKIE);
  redirect("/owner");
}

async function requireOwner(slug: string) {
  if ((await currentOwnerBusiness()) !== slug) redirect("/owner");
}

export async function updateAlertThreshold(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireOwner(slug);
  const value = String(formData.get("threshold") ?? "");
  const result = await getQueue().setAlertThreshold(slug, Number(value));
  return result.kind === "ok"
    ? { error: null, ok: "Saved. New alerts use this number.", value }
    : { error: "Choose a whole number from 0 to 20.", ok: null, value };
}

export async function updateStaffPin(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireOwner(slug);
  try {
    await getStaff().setPin(slug, String(formData.get("pin") ?? "").trim());
    return { error: null, ok: "Staff PIN changed. Staff phones need to sign in again with the new PIN." };
  } catch {
    return { error: "The Staff PIN must be 6 to 8 digits.", ok: null };
  }
}
