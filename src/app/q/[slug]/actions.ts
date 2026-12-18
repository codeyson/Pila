"use server";

import { redirect } from "next/navigation";
import { getQueue } from "@/queue/server";

export type JoinState = { error: string | null; phone: string };

export async function joinQueue(slug: string, _prev: JoinState, formData: FormData): Promise<JoinState> {
  const phone = String(formData.get("phone") ?? "");
  const result = await getQueue().join(slug, { phone });
  if (result.kind === "invalid_phone") {
    return { error: "Enter a Philippine mobile number like 0917 123 4567, or leave it blank.", phone };
  }
  if (result.kind !== "joined") redirect(`/q/${encodeURIComponent(slug)}`);
  redirect(`/t/${result.token}`);
}
