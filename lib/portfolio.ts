import { getQuote, round2 } from "./market";

/** Virtual cash every new account starts with, in rupees. */
export const STARTING_BALANCE = 100_000;

// Prisma returns Decimal columns as objects, and JSON turns them into strings.
type Numeric = number | string | { toString(): string };

export type HoldingInput = { stockSymbol: string; quantity: number; avgPrice: Numeric };

export type ValuedHolding = {
  symbol: string;
  quantity: number;
  avgPrice: number;
  currentPrice: number;
  value: number;
  investedValue: number;
  pnl: number;
  pnlPercent: number;
};

/** Values one holding at the current simulated price. */
export function valueHolding(holding: HoldingInput, now = Date.now()): ValuedHolding {
  const avgPrice = Number(holding.avgPrice);
  // Fall back to cost for a stock that is no longer in the simulator.
  const currentPrice = getQuote(holding.stockSymbol, now)?.price ?? avgPrice;
  const value = currentPrice * holding.quantity;
  const investedValue = avgPrice * holding.quantity;
  const pnl = value - investedValue;
  return {
    symbol: holding.stockSymbol,
    quantity: holding.quantity,
    avgPrice: round2(avgPrice),
    currentPrice,
    value: round2(value),
    investedValue: round2(investedValue),
    pnl: round2(pnl),
    pnlPercent: investedValue > 0 ? round2((pnl / investedValue) * 100) : 0,
  };
}

/** Cash plus holdings, and the profit or loss since the account was opened. */
export function valuePortfolio(cash: Numeric, holdings: HoldingInput[], now = Date.now()) {
  const valued = holdings.map((holding) => valueHolding(holding, now));
  const availableCash = Number(cash);
  const investedValue = round2(valued.reduce((sum, h) => sum + h.investedValue, 0));
  const currentValue = round2(valued.reduce((sum, h) => sum + h.value, 0));
  const totalValue = round2(availableCash + currentValue);
  const pnl = round2(totalValue - STARTING_BALANCE);
  return {
    holdings: valued,
    availableCash,
    investedValue,
    currentValue,
    totalValue,
    pnl,
    pnlPercent: round2((pnl / STARTING_BALANCE) * 100),
  };
}
