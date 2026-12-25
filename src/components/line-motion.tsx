"use client";

import { useRef, type ReactNode } from "react";
import { useLineMotion } from "@/lib/use-line-motion";

/** The box around a line whose people walk when it moves. Its children can stay on the server. */
export function LineMotion({ className, children }: { className: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useLineMotion(root);
  return (
    <div className={className} aria-hidden="true" ref={root}>
      {children}
    </div>
  );
}
