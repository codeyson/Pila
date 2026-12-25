"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Plays its CSS once, when it scrolls into view: `data-scene` goes from "waiting"
 * to "play". Only something still below the screen is made to wait, so without
 * JavaScript, or with reduced motion, everything is simply there.
 */
export function Scene({
  as: Tag = "div",
  className,
  style,
  children,
}: {
  as?: "div" | "li" | "ol";
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (element.getBoundingClientRect().top < window.innerHeight) return;
    element.dataset.scene = "waiting";
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Also when it was jumped past, so nothing is missing on the way back up.
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
        element.dataset.scene = "play";
        observer.disconnect();
      },
      { threshold: 0.4 },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      delete element.dataset.scene;
    };
  }, []);
  return (
    <Tag ref={root as never} className={className} style={style}>
      {children}
    </Tag>
  );
}
