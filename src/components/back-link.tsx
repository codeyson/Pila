"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { ChevronLeftIcon } from "./icons";

/**
 * "‹ Back" at the top of a page. When the person came from another Pila page,
 * it goes back in history (keeping their scroll and inputs); otherwise, e.g.
 * when the page was opened from a bookmark, it goes to `href`.
 */
export function BackLink({ href, label, className = "" }: { href: string; label: string; className?: string }) {
  const router = useRouter();
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    let cameFromHere = false;
    try {
      cameFromHere = !!document.referrer && new URL(document.referrer).origin === window.location.origin;
    } catch {}
    if (cameFromHere && window.history.length > 1) {
      event.preventDefault();
      router.back();
    }
  }
  return (
    <Link href={href} className={`back-link ${className}`} onClick={onClick}>
      <ChevronLeftIcon />
      {label}
    </Link>
  );
}
