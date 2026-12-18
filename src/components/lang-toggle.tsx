"use client";

import { useRouter } from "next/navigation";
import { LANG_COOKIE, type Lang } from "@/i18n/customer";

/** English / Tagalog switch for customer pages. Remembered for a year. */
export function LangToggle({ lang, label }: { lang: Lang; label: string }) {
  const router = useRouter();
  function choose(next: Lang) {
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }
  return (
    <div className="lang-toggle" role="group" aria-label={label}>
      <button type="button" aria-pressed={lang === "en"} onClick={() => choose("en")}>
        English
      </button>
      <button type="button" aria-pressed={lang === "tl"} onClick={() => choose("tl")}>
        Tagalog
      </button>
    </div>
  );
}
