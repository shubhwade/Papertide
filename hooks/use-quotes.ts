"use client";

import { useEffect, useState } from "react";
import { getAllQuotes, type Quote } from "@/lib/market";

/** Every simulated quote, refreshed once a second. Empty until mounted. */
export function useQuotes(): Quote[] {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  useEffect(() => {
    const update = () => setQuotes(getAllQuotes());
    const first = setTimeout(update, 0);
    const timer = setInterval(update, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);
  return quotes;
}

/** The current time to the minute, or 0 until mounted. For figures too heavy to redo every second. */
export function useMinute(): number {
  const [minute, setMinute] = useState(0);
  useEffect(() => {
    const update = () => setMinute(Math.floor(Date.now() / 60_000) * 60_000);
    const first = setTimeout(update, 0);
    const timer = setInterval(update, 10_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);
  return minute;
}
