// The models behind the labs. Fractions throughout: 0.12 means 12%.

/* ------------------------------------------------------------ company value */

export type Dcf = {
  /** Free cash flow in the past year. */
  cashFlow: number;
  growth: number;
  /** Growth for ever after the forecast years. */
  lastingGrowth: number;
  discount: number;
  years: number;
  netDebt: number;
  shares: number;
};

export function companyValue({ cashFlow, growth, lastingGrowth, discount, years, netDebt, shares }: Dcf) {
  const flows = Array.from({ length: years }, (_, i) => {
    const amount = cashFlow * (1 + growth) ** (i + 1);
    return { year: i + 1, amount, today: amount / (1 + discount) ** (i + 1) };
  });
  // A business that grows for ever as fast as money is discounted has no finite value.
  const valid = discount > lastingGrowth;
  const later = valid ? (flows[years - 1].amount * (1 + lastingGrowth)) / (discount - lastingGrowth) / (1 + discount) ** years : Infinity;
  const forecast = flows.reduce((sum, f) => sum + f.today, 0);
  const business = forecast + later;
  return { flows, forecast, later, business, perShare: (business - netDebt) / shares, laterShare: valid ? later / business : 1, valid };
}

/** The growth a price already assumes, found by bisection. Null when no growth from -50% to 100% fits. */
export function impliedGrowth(model: Dcf, price: number): number | null {
  let low = -0.5;
  let high = 1;
  const value = (growth: number) => companyValue({ ...model, growth }).perShare;
  if (value(low) > price || value(high) < price) return null;
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    if (value(middle) < price) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/* ------------------------------------------------------------------- bonds */

export type Bond = { face: number; coupon: number; years: number; rate: number };

/** Price of a bond paying half-yearly, with how long its money takes to come back. */
export function bondPrice({ face, coupon, years, rate }: Bond) {
  const periods = Math.max(Math.round(years * 2), 1);
  const step = 1 + rate / 2;
  let price = 0;
  let timed = 0;
  let curved = 0;
  for (let n = 1; n <= periods; n++) {
    const today = ((face * coupon) / 2 + (n === periods ? face : 0)) / step ** n;
    price += today;
    timed += (n / 2) * today;
    curved += ((n * (n + 1)) / 4) * today;
  }
  const macaulay = timed / price;
  return { price, macaulay, modified: macaulay / step, convexity: curved / price / step ** 2 };
}

/* ----------------------------------------------------------------- options */

/** Area under the normal curve to the left of x (Abramowitz and Stegun 26.2.17, error under 1e-7). */
export function normalCdf(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const tail = normalDensity(x) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x >= 0 ? 1 - tail : tail;
}
const normalDensity = (x: number) => Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI);

export type OptionKind = "call" | "put";
export type OptionInput = { kind: OptionKind; spot: number; strike: number; days: number; volatility: number; rate: number };

const payoff = (kind: OptionKind, spot: number, strike: number) => Math.max(kind === "call" ? spot - strike : strike - spot, 0);

/** Black-Scholes value of a European option without dividends. Theta is per day and vega per 1 point of volatility. */
export function optionValue({ kind, spot, strike, days, volatility, rate }: OptionInput) {
  const years = days / 365;
  if (years <= 0 || volatility <= 0) {
    const inside = payoff(kind, spot, strike * Math.exp(-rate * Math.max(years, 0)));
    return { price: inside, delta: inside > 0 ? (kind === "call" ? 1 : -1) : 0, gamma: 0, theta: 0, vega: 0 };
  }
  const root = volatility * Math.sqrt(years);
  const d1 = (Math.log(spot / strike) + (rate + volatility ** 2 / 2) * years) / root;
  const d2 = d1 - root;
  const later = strike * Math.exp(-rate * years);
  const sign = kind === "call" ? 1 : -1;
  return {
    price: sign * (spot * normalCdf(sign * d1) - later * normalCdf(sign * d2)),
    delta: kind === "call" ? normalCdf(d1) : normalCdf(d1) - 1,
    gamma: normalDensity(d1) / (spot * root),
    theta: (-(spot * normalDensity(d1) * volatility) / (2 * Math.sqrt(years)) - sign * rate * later * normalCdf(sign * d2)) / 365,
    vega: (spot * normalDensity(d1) * Math.sqrt(years)) / 100,
  };
}

/** One part of a position. `side` is 1 when bought and -1 when sold. */
export type Leg = { kind: OptionKind | "share"; side: 1 | -1; strike: number };

/** Profit per share at `price` with `days` left, for a position opened at `spot` with `openDays` to expiry. */
export function positionProfit(legs: Leg[], price: number, days: number, open: { spot: number; days: number; volatility: number; rate: number }) {
  return legs.reduce((sum, { kind, side, strike }) => {
    if (kind === "share") return sum + side * (price - open.spot);
    const paid = optionValue({ kind, strike, ...open }).price;
    return sum + side * (optionValue({ kind, strike, spot: price, days, volatility: open.volatility, rate: open.rate }).price - paid);
  }, 0);
}

/* --------------------------------------------------------------- two stocks */

export type Mix = { weight: number; risk: number; reward: number };

export function twoStockMixes(a: { risk: number; reward: number }, b: { risk: number; reward: number }, correlation: number, steps = 50) {
  const mixOf = (weight: number): Mix => ({
    weight,
    reward: weight * a.reward + (1 - weight) * b.reward,
    risk: Math.sqrt(Math.max((weight * a.risk) ** 2 + ((1 - weight) * b.risk) ** 2 + 2 * weight * (1 - weight) * a.risk * b.risk * correlation, 0)),
  });
  const bottom = a.risk ** 2 + b.risk ** 2 - 2 * correlation * a.risk * b.risk;
  const calmest = bottom > 1e-12 ? Math.min(Math.max((b.risk ** 2 - correlation * a.risk * b.risk) / bottom, 0), 1) : 1;
  return { mixes: Array.from({ length: steps + 1 }, (_, i) => mixOf(i / steps)), calmest: mixOf(calmest), mixOf };
}

/* ----------------------------------------------------------- moving averages */

/**
 * Holds the stock only while its short average is above its long one. Yesterday's
 * averages decide today's position, so the test never uses a price it couldn't have known.
 */
export function crossoverTest(prices: number[], short: (number | null)[], long: (number | null)[], costPerTrade: number) {
  const first = long.findIndex((v) => v !== null);
  if (first < 0 || first >= prices.length - 1) return null;
  let rule = 1;
  let hold = 1;
  let inside = false;
  let trades = 0;
  let days = 0;
  const points = [{ at: first, rule, hold }];
  for (let i = first + 1; i < prices.length; i++) {
    const want = short[i - 1]! > long[i - 1]!;
    if (want !== inside) {
      rule *= 1 - costPerTrade;
      trades++;
      inside = want;
    }
    const move = prices[i] / prices[i - 1];
    if (inside) {
      rule *= move;
      days++;
    }
    hold *= move;
    points.push({ at: i, rule, hold });
  }
  return { points, trades, invested: days / (prices.length - 1 - first), rule: rule - 1, hold: hold - 1 };
}

/* ------------------------------------------------------------ trading system */

/** Average result of a trade, counted in units of the amount risked. */
export const expectancy = (winRate: number, reward: number) => winRate * reward - (1 - winRate);

/** Runs the same trading rules many times to show how much of the result is luck. */
export function tradeRuns({ winRate, reward, risk, trades, runs = 400 }: { winRate: number; reward: number; risk: number; trades: number; runs?: number }) {
  let seed = 7;
  const random = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
  let halved = 0;
  const paths = Array.from({ length: runs }, () => {
    let money = 1;
    let high = 1;
    let half = false;
    const path = [1];
    for (let i = 0; i < trades; i++) {
      money *= random() < winRate ? 1 + risk * reward : 1 - risk;
      high = Math.max(high, money);
      half ||= money <= high / 2;
      path.push(money);
    }
    if (half) halved++;
    return path;
  });
  const band = (p: number) =>
    Array.from({ length: trades + 1 }, (_, i) => {
      const column = paths.map((path) => path[i]).sort((a, b) => a - b);
      return column[Math.round((runs - 1) * p)];
    });
  return { low: band(0.1), middle: band(0.5), high: band(0.9), halved: halved / runs };
}

/* --------------------------------------------------------------------- tax */

// Listed shares sold on or after 23 July 2024, before surcharge. Checked December 2026.
export const TAX = { short: 0.2, long: 0.125, exempt: 125_000, cess: 0.04 };

export function shareTax({ buy, sell, quantity, longTerm, exemptionUsed }: { buy: number; sell: number; quantity: number; longTerm: boolean; exemptionUsed: number }) {
  const gain = (sell - buy) * quantity;
  const exempt = longTerm ? Math.min(Math.max(TAX.exempt - exemptionUsed, 0), Math.max(gain, 0)) : 0;
  const taxable = Math.max(gain - exempt, 0);
  const tax = taxable * (longTerm ? TAX.long : TAX.short) * (1 + TAX.cess);
  return { gain, exempt, taxable, tax, kept: gain - tax };
}
