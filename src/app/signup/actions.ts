"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getOwners } from "@/owner/server";
import type { SignUpField } from "@/owner/owner";
import { setOwnerCookie } from "@/lib/owner-cookie";

export interface SignUpState {
  error: string | null;
  field: SignUpField | null;
  /** The email already has a Business, so offer to sign in. */
  emailTaken?: boolean;
  /** What was typed (not the password), because React resets the form after each submit. */
  values: { businessName: string; email: string; mobile: string; slug: string };
}

/** The visitor's IP, as Vercel reports it, for the signup limit. */
async function deviceKey(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function signUp(_prev: SignUpState, formData: FormData): Promise<SignUpState> {
  const values = {
    businessName: String(formData.get("businessName") ?? ""),
    email: String(formData.get("email") ?? ""),
    mobile: String(formData.get("mobile") ?? ""),
    slug: String(formData.get("slug") ?? ""),
  };
  const result = await getOwners().signUp({
    ...values,
    password: String(formData.get("password") ?? ""),
    deviceKey: await deviceKey(),
  });
  switch (result.kind) {
    case "ok":
      await setOwnerCookie(result.token);
      redirect(`/owner/${encodeURIComponent(result.businessSlug)}`);
    case "invalid":
      return { error: result.message, field: result.field, values };
    case "slug_taken":
      return {
        error: `Another shop already uses "${values.slug.trim().toLowerCase()}". We suggest "${result.suggestion}" instead.`,
        field: "slug",
        values: { ...values, slug: result.suggestion },
      };
    case "email_taken":
      return { error: "This email already has a business on PilaPilot. Sign in instead.", field: "email", emailTaken: true, values };
    case "too_many":
      return { error: "Too many signups from this device. Try again in an hour.", field: null, values };
  }
}
