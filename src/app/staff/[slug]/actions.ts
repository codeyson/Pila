"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getQueue } from "@/queue/server";
import { baseUrl } from "@/lib/base-url";
import { qrSvg } from "@/lib/qr";
import { GRACE_PERIOD_MS, type StaffView } from "@/queue/queue";
import { canRunLine, getStaff, staffCookieFor, staffCookieName } from "@/staff/server";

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

export type StaffOutcome = { status: StaffView; message: string };
export type StaffActionKind = "callNext" | "recall" | "skip" | "markServed" | "undo" | "close" | "open";

const LOCKED_MESSAGE = "The line can't open: the shop's PilaPilot subscription needs payment. Ask the owner.";

async function runStaffAction(slug: string, kind: StaffActionKind): Promise<string> {
  const queue = getQueue();
  switch (kind) {
    case "callNext": {
      const r = await queue.callNext(slug);
      return r.kind === "called" ? `Now calling number ${r.number}.` : "Nobody is waiting right now.";
    }
    case "recall": {
      const r = await queue.recall(slug);
      return r.kind === "recalled" ? `Calling number ${r.number} again.` : "Nobody is being called right now.";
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

async function requireStaff(slug: string) {
  if (!(await canRunLine(slug))) redirect(`/staff/${encodeURIComponent(slug)}`);
}

async function currentView(slug: string): Promise<StaffView> {
  const status = await getQueue().getStaffView(slug);
  if (!status) redirect("/");
  return status;
}

export async function staffAction(slug: string, kind: StaffActionKind): Promise<StaffOutcome> {
  await requireStaff(slug);
  const message = await runStaffAction(slug, kind);
  return { status: await currentView(slug), message };
}

/** A skipped Customer is back at the counter. For Customers without a phone, who can't tap "I'm back". */
export async function bringBack(slug: string, number: number): Promise<StaffOutcome> {
  await requireStaff(slug);
  const result = await getQueue().bringBack(slug, number);
  const message =
    result.kind === "returned"
      ? `Number ${number} is back in line and goes next.`
      : `Number ${number}'s ${GRACE_PERIOD_MS / 60_000} minutes are up. Give them a new number.`;
  return { status: await currentView(slug), message };
}

export async function setPriority(slug: string, number: number, priority: boolean): Promise<StaffOutcome> {
  await requireStaff(slug);
  const done = await getQueue().setPriority(slug, number, priority);
  const message = !done
    ? `Number ${number} isn't waiting anymore.`
    : priority
      ? `Number ${number} is in the priority lane.`
      : `Number ${number} is back in the regular line.`;
  return { status: await currentView(slug), message };
}

/** The Number just given to a walk-in, with a QR code a companion can scan to follow it. */
export type WalkInOutcome = StaffOutcome & { walkIn: { number: number; qr: string } | null };

export async function addWalkIn(slug: string, priority: boolean): Promise<WalkInOutcome> {
  await requireStaff(slug);
  const result = await getQueue().addWalkIn(slug, { priority });
  if (result.kind !== "joined") {
    return { status: await currentView(slug), message: LOCKED_MESSAGE, walkIn: null };
  }
  return {
    status: await currentView(slug),
    message: "",
    walkIn: { number: result.number, qr: await qrSvg(`${await baseUrl()}/t/${result.token}`, "#000000") },
  };
}
