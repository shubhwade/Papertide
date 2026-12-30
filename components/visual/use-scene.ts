"use client";

import { useEffect, useEffectEvent, useRef } from "react";

export type SceneFrame = {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  /** Seconds on screen since the scene was first seen. */
  t: number;
  /** True when less motion is asked for: draw one finished picture. */
  still: boolean;
  /** Reads a colour token such as `--c1`. */
  read: (name: string) => [number, number, number];
};

/** A canvas that is redrawn every frame while it is on screen, and rests when it is not. */
export function useScene(draw: (frame: SceneFrame) => void) {
  const ref = useRef<HTMLCanvasElement>(null);
  const paint = useEffectEvent(draw);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const less = window.matchMedia("(prefers-reduced-motion: reduce)");
    const style = getComputedStyle(canvas);
    const read = (name: string) => style.getPropertyValue(name).trim().split(/\s+/).map(Number) as [number, number, number];
    let w = 0;
    let h = 0;
    let frame = 0;
    let last = 0;
    let t = 0;
    let visible = false;
    // Slower devices get fewer pixels, so that the movement stays even.
    let sharpness = 2;
    let slow = 0;

    const render = () => {
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      paint({ ctx, w, h, t, still: less.matches, read });
    };
    const fit = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, sharpness);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const loop = (now: number) => {
      slow = now - last > 24 ? slow + 1 : Math.max(slow - 1, 0);
      if (slow > 40 && sharpness > 1.25) {
        sharpness -= 0.375;
        slow = 0;
        fit();
      }
      // A slow frame, or a return to the tab, must not make the picture jump.
      t += Math.min((now - last) / 1000, 0.05);
      last = now;
      render();
      frame = visible && !less.matches ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (frame || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };

    const size = new ResizeObserver(() => {
      fit();
      render();
    });
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    size.observe(canvas);
    sight.observe(canvas);
    less.addEventListener("change", start);
    // With less motion there is no loop, but a picture that follows the page must still keep up.
    const follow = () => { if (less.matches) start(); };
    window.addEventListener("scroll", follow, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      sight.disconnect();
      less.removeEventListener("change", start);
      window.removeEventListener("scroll", follow);
    };
  }, []);

  return ref;
}
