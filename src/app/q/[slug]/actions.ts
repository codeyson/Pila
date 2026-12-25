"use server";

import { redirect } from "next/navigation";
import { SMS_ON } from "@/lib/sms";
import { getQueue } from "@/queue/server";

export type JoinState = { error: "invalid_phone" | "offline" | null; phone: string };

export async function joinQueue(slug: string, _prev: JoinState, formData: FormData): Promise<JoinState> {
  // A number is only kept when a text can really reach it.
  const phone = SMS_ON && (await getQueue().canText(slug)) ? String(formData.get("phone") ?? "") : "";
  const result = await getQueue().join(slug, { phone });
  if (result.kind === "invalid_phone") return { error: "invalid_phone", phone };
  if (result.kind !== "joined") redirect(`/q/${encodeURIComponent(slug)}`);
  redirect(`/t/${result.token}`);
}
