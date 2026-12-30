"use client";

import { useState } from "react";
import { Section, Slider } from "@/components/app/parts";
import { Bar } from "@/components/trade/bar";
import { formatINR, formatPercent, formatWholeINR } from "@/lib/format";
import { shareTax, TAX } from "@/lib/labs";
import { Answer, Bench, NumberField } from "./frame";

export function TaxLab() {
  const [quantity, setQuantity] = useState(500);
  const [buy, setBuy] = useState(600);
  const [sell, setSell] = useState(1000);
  const [months, setMonths] = useState(10);
  const [used, setUsed] = useState(0);
  const longTerm = months > 12;
  const base = { buy, sell, quantity, exemptionUsed: used };
  const now = shareTax({ ...base, longTerm });
  const short = shareTax({ ...base, longTerm: false });
  const long = shareTax({ ...base, longTerm: true });
  const saved = short.tax - long.tax;
  // The price at which waiting for the lower rate leaves you no better off.
  const even = quantity > 0 ? (() => { let [lo, hi] = [buy, sell]; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (shareTax({ ...base, sell: mid, longTerm: true }).kept < short.kept) lo = mid; else hi = mid; } return hi; })() : sell;
  return (
    <Bench controls={<>
      <NumberField label="Shares" value={quantity} onChange={setQuantity} max={1e7} />
      <NumberField label="Bought at" value={buy} onChange={setBuy} prefix="₹" max={1e6} />
      <NumberField label="Selling at" value={sell} onChange={setSell} prefix="₹" max={1e6} />
      <Slider label="Held for" value={months} min={1} max={36} step={1} onChange={setMonths} format={(v) => `${v} ${v === 1 ? "month" : "months"}`} />
      <NumberField label="Long-term gains already taken this year" value={used} onChange={setUsed} prefix="₹" />
    </>}>
      <Answer label={now.gain >= 0 ? "Tax on this sale" : "This sale is a loss"} value={now.gain >= 0 ? formatWholeINR(now.tax) : formatWholeINR(-now.gain)}>
        {now.gain < 0 ? "There is no tax. You can set the loss against other capital gains and carry what is left forward for 8 years, if you file your return on time." : <>
          You gain {formatWholeINR(now.gain)} and keep <strong>{formatWholeINR(now.kept)}</strong>. {longTerm ? <>Held over 12 months, so the rate is {formatPercent(TAX.long)} after an exemption of {formatWholeINR(now.exempt)}.</> : <>Held 12 months or less, so the whole gain is taxed at {formatPercent(TAX.short, 0)}.</>}
        </>}
      </Answer>
      {now.gain > 0 && <Section title="Sell now, or wait past 12 months?" note="The same shares at the same price under each rule.">
        <div className="max-w-3xl">{[{ name: "12 months or less", r: short, on: !longTerm }, { name: "More than 12 months", r: long, on: longTerm }].map(({ name, r, on }) => (
          <div key={name} className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-2 border-t border-line py-4 sm:grid-cols-[12rem_1fr_7rem]"><span className={on ? "font-medium" : ""}>{name}{on && <span className="block text-sm font-normal text-soft">Your sale</span>}</span><Bar value={r.tax / Math.max(short.tax, 1)} color={on ? "rgb(var(--c2))" : "rgb(var(--c1))"} className="order-last col-span-2 sm:order-none sm:col-span-1" /><span className="text-right font-medium tabular-nums">{formatWholeINR(r.tax)}</span></div>
        ))}</div>
        <p className="mt-4 max-w-3xl leading-relaxed text-soft">Waiting would save <span className="text-ink">{formatWholeINR(saved)}</span>. But the price moves while you wait: if it fell below {formatINR(even)}, a drop of {formatPercent(1 - even / sell)}, you would have done better selling early and paying more tax. Tax is one reason to hold, and never the only one.</p>
      </Section>}
      <p className="text-sm leading-relaxed text-soft">Listed shares with securities transaction tax paid, for a resident individual. Includes the 4% cess but not the surcharge at high incomes. Rates checked December 2026. This teaches the rules and is not tax advice.</p>
    </Bench>
  );
}
