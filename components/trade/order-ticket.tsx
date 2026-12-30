"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Slider } from "@/components/app/parts";
import { useAccount } from "@/hooks/use-account";
import { toast } from "@/hooks/use-toast";
import { portfolioRisk, positionSize, type PortfolioRisk } from "@/lib/analytics";
import { api } from "@/lib/api";
import { CHARGES_CHECKED, deliveryCharges } from "@/lib/costs";
import { formatINR, formatPercent, formatLoss, formatWholeINR } from "@/lib/format";
import type { Quote } from "@/lib/market";
import { cn } from "@/lib/utils";

type Side = "BUY" | "SELL";

const NO_RISK = { volatility: 0, beta: 0, dayVar: 0 };

/** Choose a size, see what the order does to the whole account, then place it. */
export function OrderTicket({ quote, state, onPlaced }: { quote: Quote; state: ReturnType<typeof useAccount>; onPlaced: () => void }) {
  const { account, risk, minute } = state;
  const [side, setSide] = useState<Side>("BUY");
  const [amount, setAmount] = useState("1");
  const [confirming, setConfirming] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [stopFall, setStopFall] = useState(10);
  const [riskPercent, setRiskPercent] = useState(1);

  const quantity = Math.min(Math.max(Math.floor(Number(amount)) || 0, 0), 1_000_000);
  const held = account?.holdings.find((h) => h.symbol === quote.symbol);
  const owned = held?.quantity ?? 0;
  const cash = account?.availableCash ?? 0;
  const total = account?.totalValue ?? 0;
  const value = quantity * quote.price;
  const affordable = Math.floor(cash / quote.price);
  const limit = side === "BUY" ? affordable : owned;

  const after: PortfolioRisk | null = useMemo(() => {
    if (!account || !minute) return null;
    const change = side === "BUY" ? value : -value;
    const positions = account.holdings.map((h) => ({ symbol: h.symbol, value: h.value }));
    const mine = positions.find((p) => p.symbol === quote.symbol);
    if (mine) mine.value += change;
    else positions.push({ symbol: quote.symbol, value: change });
    return portfolioRisk(positions, account.availableCash - change, minute);
  }, [account, minute, side, value, quote.symbol]);

  const choose = (next: number) => {
    setAmount(String(Math.max(next, 0)));
    setConfirming(false);
    setError("");
  };

  const problem =
    quantity === 0
      ? "Enter how many shares."
      : quantity > limit
        ? side === "BUY"
          ? `You have cash for ${affordable} ${affordable === 1 ? "share" : "shares"}.`
          : owned ? `You own ${owned} ${owned === 1 ? "share" : "shares"}.` : `You don't own any ${quote.symbol} yet.`
        : "";

  const place = async () => {
    setPlacing(true);
    setError("");
    try {
      const order = await api.stocks.trade(quote.symbol, side, quantity);
      toast({
        variant: "success",
        title: `${side === "BUY" ? "Bought" : "Sold"} ${order.quantity} ${order.symbol}`,
        description: `Filled at ${formatINR(order.price)} a share, ${formatINR(order.total)} in all.`,
      });
      setAmount("1");
      setConfirming(false);
      await state.reload();
      onPlaced();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The order did not go through.");
    } finally {
      setPlacing(false);
    }
  };

  const weightNow = held && total ? held.value / total : 0;
  const weightAfter = total ? ((held?.value ?? 0) + (side === "BUY" ? value : -value)) / total : 0;
  const now = risk ?? NO_RISK;
  const then = after ?? NO_RISK;
  const rows = [
    { name: "Cash", was: formatWholeINR(cash), will: formatWholeINR(cash + (side === "BUY" ? -value : value)) },
    { name: `Share in ${quote.symbol}`, was: formatPercent(weightNow, 0), will: formatPercent(weightAfter, 0) },
    { name: "Volatility", was: formatPercent(now.volatility), will: formatPercent(then.volatility) },
    { name: "Beta", was: now.beta.toFixed(2), will: then.beta.toFixed(2) },
    { name: "Bad day, 1 in 20", was: formatLoss(now.dayVar), will: formatLoss(then.dayVar) },
  ];
  const charges = deliveryCharges(value, side);
  const sized = positionSize(total, cash, quote.price, quote.price * (1 - stopFall / 100), riskPercent / 100);
  const warning =
    side === "BUY" && !problem && weightAfter > 0.25
      ? `After this, ${formatPercent(weightAfter, 0)} of your account depends on one company.`
      : "";

  return (
    <div className="rounded-md border border-ink/20">
      <div role="group" aria-label="Buy or sell" className="grid grid-cols-2 border-b border-line">
        {(["BUY", "SELL"] as const).map((option) => (
          <button
            key={option}
            aria-pressed={side === option}
            onClick={() => {
              setSide(option);
              setConfirming(false);
              setError("");
            }}
            className={cn("relative h-[52px] font-medium transition-colors", side === option ? "text-ink" : "text-soft hover:text-ink")}
          >
            {option === "BUY" ? "Buy" : "Sell"}
            {side === option && <span className={cn("absolute inset-x-0 -bottom-px h-0.5", option === "BUY" ? "bg-gain" : "bg-loss")} />}
          </button>
        ))}
      </div>

      <div className="space-y-6 p-5">
        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="shares" className="label">Shares</label>
            <span className="text-sm tabular-nums text-soft">{side === "BUY" ? `Up to ${affordable.toLocaleString("en-IN")}` : `You own ${owned}`}</span>
          </div>
          <input
            id="shares"
            inputMode="numeric"
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value.replace(/\D/g, "").slice(0, 7));
              setConfirming(false);
              setError("");
            }}
            className="field h-14 text-[1.6rem] font-medium tabular-nums tracking-[-0.02em]"
          />
          <div className="mt-2 flex items-center gap-1.5">
            {(side === "BUY" ? [0.05, 0.1, 0.25] : [0.25, 0.5, 1]).map((part) => (
              <button
                key={part}
                onClick={() => choose(side === "BUY" ? Math.min(Math.floor((total * part) / quote.price), affordable) : Math.ceil(owned * part))}
                className="h-9 flex-1 rounded border border-line text-sm text-soft transition-colors hover:border-ink hover:text-ink"
              >
                {part === 1 ? "All" : `${part * 100}%`}
              </button>
            ))}
            <span className="pl-1.5 text-sm text-soft">{side === "BUY" ? "of account" : "of holding"}</span>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-soft">{side === "BUY" ? "Costs about" : "Brings in about"}</span>
            <span className="text-lg font-medium tabular-nums">{formatINR(value)}</span>
          </div>
        </div>

        <div>
          <h3 className="mb-1 font-medium">What it does to your account</h3>
          <table className="w-full text-[15px] tabular-nums">
            <thead className="sr-only"><tr><th>Measure</th><th>Now</th><th>After</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.name} className="border-b border-line last:border-0">
                  <th scope="row" className="py-2 text-left font-normal text-soft">{row.name}</th>
                  <td className="py-2 text-right text-soft">{row.was}</td>
                  <td className="w-[40%] py-2 text-right font-medium">
                    <svg width="14" height="8" viewBox="0 0 14 8" aria-hidden className="mr-2 inline text-soft" fill="none" stroke="currentColor"><path d="M0 4H13M9.500 .5 13 4 9.500 7.500" /></svg>
                    {problem ? "–" : row.will}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {warning && <p className="border-l-2 border-c2 pl-3 text-[15px] leading-relaxed">{warning}</p>}
        {(error || (problem && amount !== "")) && <p role="alert" className="text-[15px] text-loss">{error || problem}</p>}

        {confirming && !problem ? (
          <div className="space-y-3">
            <p className="text-[15px] leading-relaxed">
              {side === "BUY" ? "Buy" : "Sell"} <strong className="font-semibold">{quantity} {quote.symbol}</strong> at the market price, now {formatINR(quote.price)}?
            </p>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <button onClick={place} disabled={placing} className="btn-primary">{placing ? "Placing…" : `Confirm ${side === "BUY" ? "buy" : "sell"}`}</button>
              <button onClick={() => setConfirming(false)} disabled={placing} className="btn-line">Change</button>
            </div>
          </div>
        ) : (
          <button onClick={() => setConfirming(true)} disabled={Boolean(problem) || !account} className="btn-primary w-full">
            Review {side === "BUY" ? "buy" : "sell"} order
          </button>
        )}
      </div>

      {side === "BUY" && (
        <details className="group border-t border-line">
          <summary className="fold px-5 py-3.5 text-[15px] font-medium">Size it by what you could lose</summary>
          <div className="space-y-4 px-5 pb-5">
            <Slider label="You would sell if it fell" value={stopFall} min={2} max={30} step={1} onChange={setStopFall} format={(v) => `${v}%`} />
            <Slider label="Most you accept losing" value={riskPercent} min={0.5} max={5} step={0.5} onChange={setRiskPercent} format={(v) => `${v}% of account`} />
            <p className="text-[15px] leading-relaxed text-soft">
              Selling at {formatINR(quote.price * (1 - stopFall / 100))} would lose about {formatWholeINR(sized * quote.price * (stopFall / 100))} on {sized} shares.{" "}
              <Link href="/dashboard/labs/position-size" className="link text-ink">See the working</Link>
            </p>
            <button onClick={() => choose(sized)} disabled={!sized} className="btn-line w-full">Use {sized} {sized === 1 ? "share" : "shares"}</button>
          </div>
        </details>
      )}
      <details className="border-t border-line">
        <summary className="fold px-5 py-3.5 text-[15px] font-medium">Charges in real life: {formatINR(charges.total)}</summary>
        <div className="px-5 pb-5 text-[15px]">
          <dl className="tabular-nums">
            {[
              ["Securities transaction tax", charges.tax],
              ["Exchange, SEBI and GST", charges.exchange],
              side === "BUY" ? ["Stamp duty", charges.stamp] : ["Depository charge", charges.depository],
            ].map(([name, cost]) => (
              <div key={name} className="flex justify-between py-1"><dt className="text-soft">{name}</dt><dd>{formatINR(cost as number)}</dd></div>
            ))}
          </dl>
          <p className="mt-2 text-sm leading-relaxed text-soft">Not taken from your balance. NSE delivery rates at a discount broker with no brokerage fee, checked {CHARGES_CHECKED}.</p>
        </div>
      </details>
    </div>
  );
}
