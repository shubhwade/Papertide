"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

/** Skips movement in every animation when the visitor's system asks for less motion. */
export function RespectReducedMotion({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
