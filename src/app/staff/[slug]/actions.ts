"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getQueue } from "@/queue/server";
import { GRACE_PERIOD_MS, type QueueStatus } from "@/queue/queue";
import { getStaff, isStaffOf, staffCookieFor, staffCookieName } from "@/staff/server";

export type SignInState = { error: string | null };

export async function signInStaff(slug: string, _prev: SignInState, formData: FormData): Promise<SignInState> {
  const pin = String(formData.get("pin") ?? "").trim();
  const session = await getStaff().signIn(slug, pin);
  if (session.kind === "locked") return { error: "Too many wrong PINs. Wait 15 minutes, then try again." };
  if (session.kind === "wrong") return { error: "That PIN is not right. Ask the owner for the Staff PIN." };
  (await cookies()).set(staffCookieName(slug), session.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect(`/staff/${encodeURIComponent(slug)}`);
}

/** Signs this phone out of the Staff screen, e.g. a shared or borrowed phone. */
export async function signOutStaff(slug: string) {
  const store = await cookies();
  const cookie = await staffCookieFor(slug);
  if (cookie) {
    await getStaff().signOut(cookie.token);
    store.delete(cookie.name);
  }
  redirect(`/staff/${encodeURIComponent(slug)}`);
}

export type StaffOutcome = { status: QueueStatus; message: string };
export type StaffActionKind = "callNext" | "skip" | "markServed" | "undo" | "close" | "open";

const LOCKED_MESSAGE = "The line can't open: the shop's Pila subscription needs payment. Ask the owner.";

async function runStaffAction(slug: string, kind: StaffActionKind): Promise<string> {
  const queue = getQueue();
  switch (kind) {
    case "callNext": {
      const r = await queue.callNext(slug);
      return r.kind === "called" ? `Now calling number ${r.number}.` : "Nobody is waiting right now.";
    }
    case "skip": {
      const r = await queue.skip(slug);
      return r.kind === "skipped"
        ? `Skipped number ${r.number}. They have ${GRACE_PERIOD_MS / 60_000} minutes to come back.`
        : "Nobody is being called right now.";
    }
    case "markServed": {
      const r = await queue.markServed(slug);
      return r.kind === "served" ? `Number ${r.number} served.` : "Nobody is being called right now.";
    }
    case "close":
      await queue.setOpen(slug, false);
      return "The line is closed. New customers can't join; people already in line can still be called.";
    case "open":
      if ((await queue.setOpen(slug, true)).kind === "locked") return LOCKED_MESSAGE;
      return "The line is open. Customers can join again.";
    case "undo": {
      const r = await queue.undoLastCall(slug);
      if (r.kind !== "undone") return "Nothing to undo.";
      return r.nowServing ? `Undone. Now serving number ${r.nowServing} again.` : "Undone.";
    }
  }
}

export async function staffAction(slug: string, kind: StaffActionKind): Promise<StaffOutcome> {
  if (!(await isStaffOf(slug))) redirect(`/staff/${encodeURIComponent(slug)}`);
  const message = await runStaffAction(slug, kind);
  const status = await getQueue().getQueueStatus(slug);
  if (!status) redirect("/");
  return { status, message };
}
