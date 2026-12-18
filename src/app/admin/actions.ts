"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ADMIN_COOKIE, getAdmin, isAdmin } from "@/admin/server";

export type AdminFormState = { error: string | null; ok: string | null };

async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin");
}

export async function signInAdmin(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const result = await getAdmin().signIn(String(formData.get("password") ?? ""));
  if (result.kind === "locked") return { error: "Too many wrong tries. Wait 15 minutes, then try again.", ok: null };
  if (result.kind === "wrong") return { error: "Wrong admin password.", ok: null };
  (await cookies()).set(ADMIN_COOKIE, result.token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/admin");
}

export async function signOutAdmin() {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  if (token) await getAdmin().signOut(token);
  store.delete({ name: ADMIN_COOKIE, path: "/admin" });
  redirect("/admin");
}

export async function setApproved(slug: string, approved: boolean) {
  await requireAdmin();
  await getAdmin().setApproved(slug, approved);
  revalidatePath("/admin");
}

export async function markPaid(slug: string) {
  await requireAdmin();
  await getAdmin().markPaid(slug);
  revalidatePath("/admin");
}

export async function resetOwnerPassword(slug: string, _prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin();
  const password = String(formData.get("password") ?? "");
  const result = await getAdmin().resetOwnerPassword(slug, password);
  switch (result.kind) {
    case "ok":
      return { error: null, ok: "Password changed. Send it to the Owner, and ask them to keep it safe." };
    case "too_short":
      return { error: "Use at least 8 characters.", ok: null };
    case "no_owner":
      return { error: "This Business has no Owner login yet. Use npm run set-owner.", ok: null };
    case "business_not_found":
      return { error: "That Business no longer exists.", ok: null };
  }
}

export async function deleteBusiness(slug: string, _prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin();
  const result = await getAdmin().deleteBusiness(slug, String(formData.get("confirm") ?? ""));
  if (result.kind === "not_confirmed") return { error: `Type ${slug} exactly to delete it.`, ok: null };
  revalidatePath("/admin");
  return { error: null, ok: "Deleted." };
}
