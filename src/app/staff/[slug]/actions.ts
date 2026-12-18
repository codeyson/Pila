"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getQueue } from "@/queue/server";
import type { QueueStatus } from "@/queue/queue";
import { getStaff, isStaffOf, staffCookieName } from "@/staff/server";

export type SignInState = { error: string | null };

export async function signInStaff(slug: string, _prev: SignInState, formData: FormData): Promise<SignInState> {
  const pin = String(formData.get("pin") ?? "").trim();
  const session = await getStaff().signIn(slug, pin);
  if (!session) return { error: "That PIN is not right. Ask the owner for the Staff PIN." };
  (await cookies()).set(staffCookieName(slug), session.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect(`/staff/${encodeURIComponent(slug)}`);
}

export type CallNextOutcome = { status: QueueStatus; message: string };

export async function callNextAction(slug: string): Promise<CallNextOutcome> {
  if (!(await isStaffOf(slug))) redirect(`/staff/${encodeURIComponent(slug)}`);
  const queue = getQueue();
  const result = await queue.callNext(slug);
  const status = await queue.getQueueStatus(slug);
  if (!status) redirect("/");
  const message =
    result.kind === "called" ? `Now calling number ${result.number}.` : "Nobody is waiting right now.";
  return { status, message };
}
