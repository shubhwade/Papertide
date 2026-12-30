import { stressLoss, type PortfolioRisk } from "./analytics";
import { formatINR, formatPercent, formatWholeINR } from "./format";
import { findTerm } from "./glossary";
import type { valuePortfolio } from "./portfolio";

type Account = ReturnType<typeof valuePortfolio>;

const signed = (value: number) => `${value < 0 ? "a loss" : "a gain"} of ${formatWholeINR(Math.abs(value))}`;

/** Answers worked out from the account, for when the AI service is not available. */
export function answer(question: string, account: Account, risk: PortfolioRisk | null): string {
  const text = question.toLowerCase();
  const held = account.holdings.find((h) => new RegExp(`(^|[^a-z])${h.symbol.toLowerCase()}($|[^a-z])`).test(text));

  if (held) {
    const part = risk?.parts.find((p) => p.symbol === held.symbol);
    return `You own **${held.quantity} ${held.symbol}** at an average of ${formatINR(held.avgPrice)}. The price is ${formatINR(held.currentPrice)}, ${signed(held.pnl)}.`
      + (part ? ` It is ${formatPercent(part.weight, 0)} of the money in your stocks and ${formatPercent(part.riskShare, 0)} of the risk.` : "");
  }

  const asksMeaning = /what (is|are|does)|explain|meaning|define/.test(text);
  const term = findTerm(question);
  if (term && asksMeaning && !/\bmy\b/.test(text)) return `**${term.word}.** ${term.meaning}`;

  if (!risk) {
    if (/portfolio|own|hold|risk|divers|crash|fall|doing/.test(text)) return "You don't own any stocks yet, so your account can't move. Buy a small amount of one company you know and ask me again.";
  } else {
    const top = risk.parts[0];
    if (/crash|fall|drop|worst|lose/.test(text)) {
      return `If the market fell 20%, your account would lose about **${formatWholeINR(-stressLoss(risk, -0.2))}**. On an ordinary bad day, about 1 in 20, expect to lose more than ${formatWholeINR(risk.dayVar)}.`;
    }
    if (/divers|concentrat|spread/.test(text)) {
      if (risk.parts.length === 1) return `No. All your stock money is in **${top.symbol}**, so one company decides everything. Companies in other sectors would spread the risk.`;
      return `Your ${risk.parts.length} holdings spread risk like **${risk.effectiveHoldings.toFixed(1)} equal ones**. ${risk.sectors[0].sector} is your largest sector, at ${formatPercent(risk.sectors[0].weight, 0)} of the money in stocks. Companies in other sectors would spread it further.`;
    }
    if (/risk|volatil|safe|beta/.test(text)) {
      return `Your account swings about **${formatPercent(risk.volatility, risk.volatility < 0.1 ? 1 : 0)} a year** and moves ${risk.beta.toFixed(2)}% for each 1% the market moves. **${top.symbol}** brings the most risk, ${formatPercent(top.riskShare, 0)} of it, from ${formatPercent(top.weight, 0)} of the money.`;
    }
    if (/portfolio|own|hold|doing|stocks/.test(text)) {
      const best = [...account.holdings].sort((a, b) => b.pnl - a.pnl)[0];
      return `Your account is worth **${formatWholeINR(account.totalValue)}**, ${signed(account.pnl)} since you started. ${formatPercent(risk.invested / risk.total, 0)} of it is in ${risk.parts.length} ${risk.parts.length === 1 ? "stock" : "stocks"}. ${best.symbol} has done the most for you: ${signed(best.pnl)}.`;
    }
  }
  if (term) return `**${term.word}.** ${term.meaning}`;
  if (/\b(buy|sell)\b/.test(text)) return "I can't tell you what to buy or sell. Before an order, ask what you expect to happen, what would prove you wrong, and how much you would lose then. The order form shows what the trade would do to your risk.";
  return "I can work out answers about your account, such as how it is doing, how risky it is and what a crash would cost. I can also explain finance words, such as beta or P/E ratio.";
}
