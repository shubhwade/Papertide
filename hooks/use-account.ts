"use client";

import { useMemo } from "react";
import { useApi } from "@/hooks/use-api";
import { useMinute, useQuotes } from "@/hooks/use-quotes";
import { portfolioRisk } from "@/lib/analytics";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { valuePortfolio } from "@/lib/portfolio";

/** The signed-in person's cash and holdings at the latest simulated prices, with their risk. */
export function useAccount() {
  const { user, refreshUser } = useAuth();
  const quotes = useQuotes();
  const { data: raw, error, reload } = useApi("holdings", api.stocks.holdings);
  const cash = user?.virtualBalance ?? 0;
  // Risk is measured over a year of closes, so once a minute is often enough.
  const minute = useMinute();

  const account = useMemo(() => (raw && quotes.length ? valuePortfolio(cash, raw) : null), [raw, cash, quotes]);
  const risk = useMemo(() => {
    if (!raw || !minute) return null;
    const { holdings } = valuePortfolio(cash, raw, minute);
    return portfolioRisk(holdings.map((h) => ({ symbol: h.symbol, value: h.value })), cash, minute);
  }, [raw, cash, minute]);

  return {
    account,
    risk,
    quotes,
    minute,
    error,
    reload: async () => {
      reload();
      await refreshUser();
    },
  };
}
