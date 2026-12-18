"use server";

import { redirect } from "next/navigation";
import { getQueue } from "@/queue/server";

export async function joinQueue(slug: string) {
  const result = await getQueue().join(slug);
  if (result.kind !== "joined") redirect(`/q/${encodeURIComponent(slug)}`);
  redirect(`/t/${result.token}`);
}
