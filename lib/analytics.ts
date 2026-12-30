// Portfolio and risk maths used by the pages. Everything here is a pure function of
// its inputs, works in fractions (0.12 means 12%) and is covered by tests.
import { DAY, getHistory, getIndexHistory, getStock, priceAt, TRADING_DAYS } from "./market";

/** Yearly return on cash that costs no risk. An assumption for the Sharpe ratio. */
export const RISK_FREE = 0.06;

/* --------------------------------------------------------------- statistics */

export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export function covariance(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;
  const mx = mean(xs);
  const my = mean(ys);
  let sum = 0;
  for (let i = 0; i < n; i++) sum += (xs[i] - mx) * (ys[i] - my);
  return sum / (n - 1);
}

export const deviation = (xs: number[]) => Math.sqrt(covariance(xs, xs));

export function correlation(xs: number[], ys: number[]): number {
  const spread = deviation(xs) * deviation(ys);
  return spread > 0 ? covariance(xs, ys) / spread : 0;
}

/** The value below which a fraction `p` of the numbers fall, with interpolation. */
export function quantile(xs: number[], p: number): number {
  if (!xs.length) return 0;
  const sorted = [...xs].sort((a, b) => a - b);
  const at = (sorted.length - 1) * Math.min(Math.max(p, 0), 1);
  const low = Math.floor(at);
  const high = Math.ceil(at);
  return sorted[low] + (sorted[high] - sorted[low]) * (at - low);
}

/** Simple day-to-day returns of a price series. */
export const returnsOf = (prices: number[]) => prices.slice(1).map((price, i) => price / prices[i] - 1);

export const annualVolatility = (returns: number[]) => deviation(returns) * Math.sqrt(TRADING_DAYS);

export type Drawdown = { depth: number; peak: number; trough: number };

/** The deepest fall from a high point to a later low point. `depth` is negative. */
export function maxDrawdown(prices: number[]): Drawdown {
  let high = 0;
  const worst: Drawdown = { depth: 0, peak: 0, trough: 0 };
  prices.forEach((price, i) => {
    if (price > prices[high]) high = i;
    const depth = price / prices[high] - 1;
    if (depth < worst.depth) Object.assign(worst, { depth, peak: high, trough: i });
  });
  return worst;
}

/** How far each price is below its highest price so far. */
export function drawdowns(prices: number[]): number[] {
  let high = -Infinity;
  return prices.map((price) => price / (high = Math.max(high, price)) - 1);
}

/**
 * Historical value at risk: the loss that was exceeded on the worst (1 - level) of
 * days. `shortfall` is the average loss on those days. Both are positive numbers.
 */
export function valueAtRisk(returns: number[], level = 0.95) {
  if (!returns.length) return { var: 0, shortfall: 0 };
  const cut = quantile(returns, 1 - level);
  const tail = returns.filter((r) => r <= cut);
  return { var: Math.max(-cut, 0), shortfall: Math.max(-mean(tail), 0) };
}

export function movingAverage(prices: number[], window: number): (number | null)[] {
  let sum = 0;
  return prices.map((price, i) => {
    sum += price - (i >= window ? prices[i - window] : 0);
    return i >= window - 1 ? sum / window : null;
  });
}

/** Wilder's relative strength index, from 0 to 100. */
export function rsi(prices: number[], window = 14): (number | null)[] {
  let gain = 0;
  let loss = 0;
  return prices.map((price, i) => {
    if (i === 0) return null;
    const move = price - prices[i - 1];
    const up = Math.max(move, 0);
    const down = Math.max(-move, 0);
    if (i <= window) {
      gain += up / window;
      loss += down / window;
      if (i < window) return null;
    } else {
      gain = (gain * (window - 1) + up) / window;
      loss = (loss * (window - 1) + down) / window;
    }
    if (loss === 0) return gain === 0 ? 50 : 100;
    return 100 - 100 / (1 + gain / loss);
  });
}

/* ----------------------------------------------------------------- one stock */

export type StockStats = {
  yearReturn: number;
  volatility: number;
  beta: number;
  /** Share of the stock's ups and downs explained by the market, from 0 to 1. */
  marketShare: number;
  sharpe: number;
  drawdown: Drawdown;
  low: number;
  high: number;
  /** 0 at the lowest close of the period, 1 at the highest. */
  rangePosition: number;
  worstDay: number;
};

export function stockStats(symbol: string, now = Date.now(), days = 366): StockStats | null {
  const prices = getHistory(symbol, days, now).map((close) => close.price);
  if (prices.length < 3) return null;
  const returns = returnsOf(prices);
  const market = returnsOf(getIndexHistory(days, now).map((close) => close.price));
  const latest = priceAt(symbol, now)!;
  const low = Math.min(...prices, latest);
  const high = Math.max(...prices, latest);
  const volatility = annualVolatility(returns);
  const yearReturn = latest / prices[0] - 1;
  return {
    yearReturn,
    volatility,
    beta: covariance(returns, market) / covariance(market, market),
    marketShare: correlation(returns, market) ** 2,
    sharpe: (yearReturn - RISK_FREE) / volatility,
    drawdown: maxDrawdown(prices),
    low,
    high,
    rangePosition: high > low ? (latest - low) / (high - low) : 0.5,
    worstDay: Math.min(...returns),
  };
}

/* ----------------------------------------------------------------- portfolios */

/** Rupees held in each stock. */
export type Position = { symbol: string; value: number };

export type RiskPart = {
  symbol: string;
  sector: string;
  value: number;
  /** Share of the money in stocks. */
  weight: number;
  /** Share of the portfolio's volatility that comes from this stock. The shares add to 1. */
  riskShare: number;
  volatility: number;
  beta: number;
};

export type PortfolioRisk = {
  invested: number;
  total: number;
  /** Yearly volatility of the whole account, with cash counted as riskless. */
  volatility: number;
  /** Yearly volatility of the stocks alone. */
  stockVolatility: number;
  beta: number;
  /** Rupees that could be lost in one day, exceeded on about 1 day in 20. */
  dayVar: number;
  /** Average loss in rupees on those worse days. */
  dayShortfall: number;
  /** Number of equal-sized holdings that would be as spread out as this one. */
  effectiveHoldings: number;
  /** How much volatility spreading out removes, from 0 to 1. */
  diversification: number;
  parts: RiskPart[];
  sectors: { sector: string; weight: number }[];
};

/**
 * Risk of today's holdings, measured by asking how this exact mix would have moved
 * on each day of the past year.
 */
export function portfolioRisk(positions: Position[], cash: number, now = Date.now(), days = 366): PortfolioRisk | null {
  const held = positions.filter(({ symbol, value }) => value > 0 && getStock(symbol));
  if (!held.length) return null;
  const invested = held.reduce((sum, p) => sum + p.value, 0);
  const total = invested + Math.max(cash, 0);
  const series = held.map((p) => returnsOf(getHistory(p.symbol, days, now).map((close) => close.price)));
  const market = returnsOf(getIndexHistory(days, now).map((close) => close.price));
  const weights = held.map((p) => p.value / invested);
  const mix = series[0].map((_, day) => series.reduce((sum, r, i) => sum + weights[i] * r[day], 0));
  const variance = covariance(mix, mix);
  const marketVariance = covariance(market, market);
  const vols = series.map(annualVolatility);

  const parts = held.map((p, i) => ({
    symbol: p.symbol,
    sector: getStock(p.symbol)!.sector as string,
    value: p.value,
    weight: weights[i],
    riskShare: variance > 0 ? (weights[i] * covariance(series[i], mix)) / variance : weights[i],
    volatility: vols[i],
    beta: covariance(series[i], market) / marketVariance,
  }));

  const bySector = new Map<string, number>();
  for (const part of parts) bySector.set(part.sector, (bySector.get(part.sector) ?? 0) + part.weight);

  const stockVolatility = annualVolatility(mix);
  const averageVolatility = weights.reduce((sum, w, i) => sum + w * vols[i], 0);
  const day = valueAtRisk(mix, 0.95);
  return {
    invested,
    total,
    volatility: stockVolatility * (invested / total),
    stockVolatility,
    beta: (covariance(mix, market) / marketVariance) * (invested / total),
    dayVar: day.var * invested,
    dayShortfall: day.shortfall * invested,
    effectiveHoldings: 1 / weights.reduce((sum, w) => sum + w * w, 0),
    diversification: averageVolatility > 0 ? 1 - stockVolatility / averageVolatility : 0,
    parts: parts.sort((a, b) => b.riskShare - a.riskShare),
    sectors: [...bySector].map(([sector, weight]) => ({ sector, weight })).sort((a, b) => b.weight - a.weight),
  };
}

export function correlationMatrix(symbols: string[], now = Date.now(), days = 366): number[][] {
  const series = symbols.map((symbol) => returnsOf(getHistory(symbol, days, now).map((close) => close.price)));
  return series.map((a) => series.map((b) => (a === b ? 1 : correlation(a, b))));
}

/** Loss in rupees if the market moved by `move`, assuming each stock follows its beta. */
export function stressLoss(risk: PortfolioRisk, move: number): number {
  return risk.parts.reduce((sum, part) => sum + part.value * Math.max(part.beta * move, -1), 0);
}

/* ------------------------------------------------------------ value over time */

export type TradeRecord = {
  stockSymbol: string;
  type: "BUY" | "SELL";
  quantity: number;
  price: number;
  timestamp: string | number | Date;
};

export type ValuePoint = { time: number; value: number; invested: number };

/** Trades made before the market was rebuilt filled at prices this history doesn't have. */
const matchesHistory = (trade: TradeRecord) => {
  const price = priceAt(trade.stockSymbol, new Date(trade.timestamp).getTime());
  return price !== null && Math.abs(price / trade.price - 1) < 0.01;
};

/**
 * Rebuilds what the account was worth at each midnight since the first trade, and now.
 * `cash` and `holdings` are today's; older ones follow from undoing each trade.
 */
export function valueHistory(
  trades: TradeRecord[],
  holdings: { stockSymbol: string; quantity: number }[],
  cash: number,
  now = Date.now()
): ValuePoint[] {
  const ordered = trades
    .map((trade) => ({ ...trade, at: new Date(trade.timestamp).getTime() }))
    .sort((a, b) => b.at - a.at);
  const lastOld = ordered.findIndex((trade) => !matchesHistory(trade));
  const usable = lastOld === -1 ? ordered : ordered.slice(0, lastOld);
  const start = lastOld === -1 ? (ordered.at(-1)?.at ?? now) : ordered[lastOld].at + 1;

  const shares = new Map(holdings.map((h) => [h.stockSymbol, h.quantity]));
  let money = cash;
  const valueNow = (time: number): ValuePoint => {
    let invested = 0;
    for (const [symbol, quantity] of shares) invested += quantity * (priceAt(symbol, time) ?? 0);
    return { time, value: money + invested, invested };
  };

  const points = [valueNow(now)];
  const lastMidnight = getHistory("TCS", 1, now)[0].time;
  let next = 0;
  for (let time = lastMidnight; ; time -= DAY) {
    const at = Math.max(time, start - 1);
    while (next < usable.length && usable[next].at > at) {
      const { stockSymbol, type, quantity, price } = usable[next++];
      const sign = type === "BUY" ? 1 : -1;
      shares.set(stockSymbol, (shares.get(stockSymbol) ?? 0) - sign * quantity);
      money += sign * quantity * price;
    }
    points.push(valueNow(at));
    if (at < time || time <= start) break;
  }
  return points.reverse();
}

/** The same starting money put in the index on the first day instead. */
export function indexComparison(points: ValuePoint[], now = Date.now()): number[] {
  if (!points.length) return [];
  const span = Math.ceil((now - points[0].time) / DAY) + 2;
  const index = getIndexHistory(span, now);
  let i = 0;
  const levels = points.map(({ time }) => {
    while (i + 1 < index.length && index[i + 1].time <= time) i++;
    return index[i].price;
  });
  return levels.map((level) => (points[0].value * level) / levels[0]);
}

/* ----------------------------------------------------------------- sizing */

/**
 * Shares to buy so that hitting the stop loses no more than `riskFraction` of the
 * account, without spending more than the cash available.
 */
export function positionSize(account: number, cash: number, price: number, stop: number, riskFraction: number): number {
  if (price <= 0 || stop >= price) return 0;
  const byRisk = Math.floor((account * riskFraction) / (price - stop) + 1e-9);
  return Math.max(Math.min(byRisk, Math.floor(cash / price)), 0);
}
