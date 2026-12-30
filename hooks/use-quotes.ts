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
