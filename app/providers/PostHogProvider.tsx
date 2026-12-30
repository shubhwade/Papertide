"use client";

import posthog from "posthog-js";
import { PostHogProvider } from "posthog-js/react";
import type { ReactNode } from "react";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;

// Start before the first render: effects in child components run before those in
// their parents, so starting in an effect here would lose the first page view.
if (typeof window !== "undefined" && key) {
  posthog.init(key, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
    person_profiles: "identified_only",
    capture_pageview: false, // PostHogPageView reports them
  });
}

/** Sends analytics only when a PostHog key is set. */
export function PHProvider({ children }: { children: ReactNode }) {
  return key ? <PostHogProvider client={posthog}>{children}</PostHogProvider> : children;
}
