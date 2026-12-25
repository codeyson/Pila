"use server";

import { redirect } from "next/navigation";
import { currentOwnerBusiness } from "@/owner/server";
import { SMS_ON } from "@/lib/sms";
import { getQueue } from "@/queue/server";

export type JoinState = { error: "invalid_phone" | "offline" | null; phone: string };

export async function joinQueue(slug: string, _prev: JoinState, formData: FormData): Promise<JoinState> {
  // A number is only kept when a text can really reach it.
  const phone = SMS_ON && (await getQueue().canText(slug)) ? String(formData.get("phone") ?? "") : "";
  // On the Owner's own device this is them trying the line, so it stays out of the stats.
  const test = (await currentOwnerBusiness()) === slug;
  const result = await getQueue().join(slug, { phone, test });
  if (result.kind === "invalid_phone") return { error: "invalid_phone", phone };
  if (result.kind !== "joined") redirect(`/q/${encodeURIComponent(slug)}`);
  redirect(`/t/${result.token}`);
}
