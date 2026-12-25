"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";

/**
 * Lets a line close up the way people do. Inside `root`, everything marked
 * `data-move="<key>"` that ends up somewhere else after a render walks (or, on
 * a list, slides) from its old place. The new state is on screen from the first
 * frame: nothing waits for the motion, and taps work throughout.
 */
export function useLineMotion(root: RefObject<HTMLElement | null>, style: "walk" | "slide" = "walk") {
  const before = useRef<{ width: number; places: Map<string, Place> } | null>(null);

  // No dependency list on purpose: any render can move the line.
  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const places = new Map<string, Place>();
    const moved: { node: HTMLElement; dx: number; dy: number }[] = [];
    const last = before.current;
    // A turned phone or a resized window moves everything; that isn't the line moving.
    const comparable = last !== null && last.width === element.offsetWidth;
    for (const node of element.querySelectorAll<HTMLElement>("[data-move]")) {
      const key = node.dataset.move!;
      const place = placeIn(element, node);
      places.set(key, place);
      const old = comparable ? last.places.get(key) : undefined;
      if (old && (old.x !== place.x || old.y !== place.y)) moved.push({ node, dx: old.x - place.x, dy: old.y - place.y });
    }
    before.current = { width: element.offsetWidth, places };
    if (moved.length === 0 || !canAnimate()) return;
    moved.forEach(({ node, dx, dy }, i) => {
      // Someone who steps up to the counter is drawn anew there; they shouldn't also "arrive".
      for (const running of node.getAnimations()) running.cancel();
      if (style === "slide") {
        node.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], {
          duration: 200,
          easing: EASE_OUT,
        });
        return;
      }
      const steps = Math.min(4, Math.max(1, Math.round(Math.abs(dx) / 28)));
      node.animate(walk(dx, dy, steps), {
        duration: 240 + steps * 90,
        delay: Math.min(i * 60, 300),
        easing: "cubic-bezier(0.3, 0, 0.2, 1)",
        fill: "backwards",
      });
    });
  });
}

type Place = { x: number; y: number };

const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";

function canAnimate() {
  return "animate" in Element.prototype && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Where a node sits in the layout, ignoring any motion it is in the middle of. */
function placeIn(root: HTMLElement, node: HTMLElement): Place {
  const at = pageOffset(node);
  const from = pageOffset(root);
  return { x: at.x - from.x, y: at.y - from.y };
}

function pageOffset(node: HTMLElement): Place {
  let x = 0;
  let y = 0;
  for (let el: Element | null = node; el instanceof HTMLElement; el = el.offsetParent) {
    x += el.offsetLeft;
    y += el.offsetTop;
  }
  return { x, y };
}

/** Small hops with a waddle, feet back on the floor between them. */
function walk(dx: number, dy: number, steps: number): Keyframe[] {
  const frames = steps * 2;
  return Array.from({ length: frames + 1 }, (_, i) => {
    const left = 1 - i / frames;
    const inAir = i % 2 === 1;
    const lean = inAir ? (i % 4 === 1 ? -4 : 4) : 0;
    return { transform: `translate(${dx * left}px, ${dy * left - (inAir ? 6 : 0)}px) rotate(${lean}deg)` };
  });
}
