"use client";

import { useEffect, useRef, useState } from "react";

export const wantsLessMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * For elements that move when they come into view. The state is "still" on the server,
 * for things already on screen and when less motion is asked for, so nothing depends on
 * the script to be readable. Anything further down goes from "wait" to "go".
 */
export function useSeen<T extends HTMLElement>(amount = 0.25) {
  const ref = useRef<T>(null);
  const [state, setState] = useState<"still" | "wait" | "go">("still");

  useEffect(() => {
    const element = ref.current;
    if (!element || wantsLessMotion() || element.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    let first = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("go");
          observer.disconnect();
        } else if (first) setState("wait");
        first = false;
      },
      { threshold: amount }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [amount]);

  return [ref, state] as const;
}
