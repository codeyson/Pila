"use client";

import { useEffect } from "react";
import { rememberTicket } from "@/lib/remembered-ticket";

export function RememberTicket({ slug, token, day }: { slug: string; token: string; day: string }) {
  useEffect(() => {
    rememberTicket(slug, { token, day });
  }, [slug, token, day]);
  return null;
}
