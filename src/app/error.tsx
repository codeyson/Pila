"use client";

import { useEffect } from "react";
import { Brand } from "@/components/icons";
import { PilotFigure } from "@/kapila/figure";

/** Anything unexpected on any page. Customers see this too, so it says both languages. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="stack">
      <Brand />
      <div className="lost" aria-hidden="true">
        <PilotFigure />
      </div>
      <h1 className="business">This page didn&apos;t load.</h1>
      <p className="lead">Your place in line is safe. Check your internet, then try again.</p>
      <p className="lead" lang="tl">
        Ligtas ang puwesto mo sa pila. Tingnan ang internet mo, saka subukan ulit.
      </p>
      <button className="button" type="button" onClick={() => retry()}>
        Try again
      </button>
    </div>
  );
}
