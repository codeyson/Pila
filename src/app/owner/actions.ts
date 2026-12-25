"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getQueue } from "@/queue/server";
import { getStaff } from "@/staff/server";
import { currentOwnerBusiness, getOwners, OWNER_COOKIE } from "@/owner/server";
import { setOwnerCookie } from "@/lib/owner-cookie";

/** `value` echoes what was typed, because React resets the form after each submit. */
export type FormState = { error: string | null; ok: string | null; value?: string };

export async function signInOwner(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "");
  const session = await getOwners().signIn(email, String(formData.get("password") ?? ""));
  if (session.kind === "locked") {
    return { error: "Too many wrong tries. Wait 15 minutes, then try again.", ok: null, value: email };
  }
  if (session.kind === "wrong") return { error: "That email and password don't match.", ok: null, value: email };
  await setOwnerCookie(session.token);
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

/** A Get started step: the poster was printed, saved or sent, or the QR went on a TV. */
export async function posterReady(slug: string) {
  await requireOwner(slug);
  await getQueue().markPosterReady(slug);
}

export async function renameSlug(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireOwner(slug);
  const value = String(formData.get("slug") ?? "");
  const result = await getQueue().renameSlug(slug, value);
  switch (result.kind) {
    case "invalid":
      return { error: "Use 3 to 40 lowercase letters, numbers and dashes, like juans-barbershop.", ok: null, value };
    case "taken":
      return { error: "Another shop uses that link. Try a different one.", ok: null, value };
    case "business_not_found":
      redirect("/owner");
    case "ok":
      if (result.slug === slug) return { error: null, ok: "That's already your link.", value };
      redirect(`/owner/${encodeURIComponent(result.slug)}?renamed=1`);
  }
}

export async function updateStaffPin(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireOwner(slug);
  const before = await getQueue().getOwnerStats(slug);
  try {
    await getStaff().setPin(slug, String(formData.get("pin") ?? "").trim());
    revalidatePath(`/owner/${slug}`); // The first PIN brings out the Staff link and ticks Get started.
    return {
      error: null,
      ok: before?.staffPinSet
        ? "Staff PIN changed. Staff phones need to sign in again with the new PIN."
        : "Staff PIN set. Now send your workers the Staff link and tell them the PIN.",
    };
  } catch {
    return { error: "The Staff PIN must be 6 to 8 digits.", ok: null };
  }
}
