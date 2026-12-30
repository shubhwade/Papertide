import { stressLoss, type PortfolioRisk } from "./analytics";
import { formatPercent, formatWholeINR } from "./format";
import type { ValuedHolding } from "./portfolio";

export type Insight = { title: string; text: string; href: string; action: string };

/** The few things most worth knowing about an account, most important first. */
export function insightsFor(risk: PortfolioRisk, holdings: ValuedHolding[]): Insight[] {
  const found: Insight[] = [];
  const top = risk.parts[0];
  const share = top.value / risk.total;
  const cash = 1 - risk.invested / risk.total;

  if (risk.parts.length > 1 && top.riskShare > top.weight * 1.25 && top.riskShare > 0.25) {
    found.push({
      title: `${top.symbol} carries ${formatPercent(top.riskShare, 0)} of your risk`,
      text: `It is only ${formatPercent(top.weight, 0)} of the money in your stocks, but it swings harder than the others and moves with them.`,
      href: "/dashboard/portfolio#risk", action: "See the split",
    });
  }
  if (share > 0.3) {
    found.push({
      title: `${formatPercent(share, 0)} of your account is ${top.symbol}`,
      text: "One bad piece of news about one company would reach your whole account.",
      href: "/dashboard/portfolio#mix", action: "Try a different mix",
    });
  }
  const sector = risk.sectors[0];
  if (risk.parts.length > 2 && sector.weight > 0.5) {
    found.push({
      title: `More than half your stocks are in ${sector.sector}`,
      text: "Companies in one sector tend to fall together, so several of them spread risk less than they seem to.",
      href: "/dashboard/portfolio#together", action: "See what moves together",
    });
  }
  if (risk.effectiveHoldings < 5 && risk.parts.length < 6) {
    found.push({
      title: risk.parts.length === 1
        ? `All your stock money is in ${top.symbol}`
        : `Your ${risk.parts.length} holdings spread risk like ${risk.effectiveHoldings.toFixed(1)} equal ones`,
      text: "Adding companies from other sectors usually lowers the swings without lowering the return you can expect.",
      href: "/dashboard/stocks", action: "Look at the market",
    });
  }
  const loser = [...holdings].sort((a, b) => a.pnlPercent - b.pnlPercent)[0];
  if (loser && loser.pnlPercent <= -10) {
    found.push({
      title: `${loser.symbol} must rise ${formatPercent(loser.avgPrice / loser.currentPrice - 1, 0)} to get back to what you paid`,
      text: `It is down ${formatPercent(-loser.pnlPercent / 100, 0)}. The price you paid does not matter to the market, so ask whether you would buy it today.`,
      href: `/dashboard/stocks/${loser.symbol}`, action: `Look at ${loser.symbol}`,
    });
  }
  if (cash > 0.4) {
    found.push({
      title: cash > 0.95 ? "Almost all of your account is cash" : `${formatPercent(cash, 0)} of your account is cash`,
      text: "Cash can't fall, and in this simulator it doesn't earn anything either.",
      href: "/dashboard/stocks", action: "Look at the market",
    });
  }
  found.push({
    title: `A 20% market fall would cost about ${formatWholeINR(-stressLoss(risk, -0.2))}`,
    text: `Your account moves ${risk.beta.toFixed(2)}% for each 1% the market moves, counting your cash.`,
    href: "/dashboard/portfolio#stress", action: "Test other falls",
  });
  return found.slice(0, 3);
}
