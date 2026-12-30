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

export type Trade = {
  id: number;
  stockSymbol: string;
  type: "BUY" | "SELL";
  quantity: number;
  price: number;
  timestamp: string | Date;
};

export type ClosedTrade = {
  id: number;
  symbol: string;
  quantity: number;
  /** Average price paid for the shares that were sold. */
  cost: number;
  price: number;
  profit: number;
  timestamp: string | Date;
};

/** The profit or loss locked in by each sale, against the average cost at that moment. Oldest first. */
export function closedTrades(trades: Trade[]): ClosedTrade[] {
  const held = new Map<string, { quantity: number; cost: number }>();
  const closed: ClosedTrade[] = [];
  const ordered = [...trades].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime() || a.id - b.id);
  for (const { id, stockSymbol: symbol, type, quantity, price, timestamp } of ordered) {
    const position = held.get(symbol) ?? { quantity: 0, cost: 0 };
    if (type === "BUY") {
      const total = position.quantity + quantity;
      held.set(symbol, { quantity: total, cost: (position.quantity * position.cost + quantity * price) / total });
    } else {
      closed.push({ id, symbol, quantity, cost: round2(position.cost), price, profit: round2((price - position.cost) * quantity), timestamp });
      held.set(symbol, { ...position, quantity: Math.max(position.quantity - quantity, 0) });
    }
  }
  return closed;
}
