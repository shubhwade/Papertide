// The simulated market. A price depends only on the stock and the time, so the
// browser and the server always agree on it without any network calls or storage.
//
// Each day's return is built the way a factor model describes a real stock:
//
//   return = beta x market move + sector move + the company's own move
//
// so stocks rise and fall together, sectors cluster, and spreading money across
// sectors really does lower risk. The betas and volatilities are chosen for
// teaching. They are not estimates for the real companies.

/**
 * `basePrice` is the price at ANCHOR. `beta` is how strongly the stock follows the
 * market, and `ownVol` is the yearly volatility that belongs to the company alone.
 */
export const STOCKS = [
  { symbol: "RELIANCE", name: "Reliance Industries", sector: "Oil & Gas", basePrice: 2288.39, beta: 1.0, ownVol: 0.19 },
  { symbol: "TCS", name: "Tata Consultancy Services", sector: "IT", basePrice: 3288.61, beta: 0.75, ownVol: 0.17 },
  { symbol: "INFY", name: "Infosys", sector: "IT", basePrice: 1430.09, beta: 0.85, ownVol: 0.19 },
  { symbol: "HDFCBANK", name: "HDFC Bank", sector: "Banking", basePrice: 1811.16, beta: 1.0, ownVol: 0.15 },
  { symbol: "ICICIBANK", name: "ICICI Bank", sector: "Banking", basePrice: 939.38, beta: 1.1, ownVol: 0.17 },
  { symbol: "KOTAKBANK", name: "Kotak Mahindra Bank", sector: "Banking", basePrice: 1687.11, beta: 0.95, ownVol: 0.17 },
  { symbol: "SBIN", name: "State Bank of India", sector: "Banking", basePrice: 632.26, beta: 1.2, ownVol: 0.2 },
  { symbol: "BHARTIARTL", name: "Bharti Airtel", sector: "Telecom", basePrice: 1173.98, beta: 0.8, ownVol: 0.19 },
  { symbol: "ITC", name: "ITC Limited", sector: "FMCG", basePrice: 436.97, beta: 0.65, ownVol: 0.16 },
  { symbol: "HINDUNILVR", name: "Hindustan Unilever", sector: "FMCG", basePrice: 2546.66, beta: 0.5, ownVol: 0.16 },
  { symbol: "LT", name: "Larsen & Toubro", sector: "Infrastructure", basePrice: 3059.88, beta: 1.1, ownVol: 0.19 },
  { symbol: "AXISBANK", name: "Axis Bank", sector: "Banking", basePrice: 1251.61, beta: 1.2, ownVol: 0.19 },
  { symbol: "WIPRO", name: "Wipro", sector: "IT", basePrice: 460.13, beta: 0.85, ownVol: 0.21 },
  { symbol: "HCLTECH", name: "HCL Technologies", sector: "IT", basePrice: 1374.08, beta: 0.85, ownVol: 0.2 },
  { symbol: "ASIANPAINT", name: "Asian Paints", sector: "Consumer Goods", basePrice: 2764, beta: 0.7, ownVol: 0.2 },
  { symbol: "MARUTI", name: "Maruti Suzuki", sector: "Automobile", basePrice: 11699.09, beta: 0.95, ownVol: 0.2 },
  { symbol: "TATAMOTORS", name: "Tata Motors", sector: "Automobile", basePrice: 749.74, beta: 1.4, ownVol: 0.27 },
  { symbol: "BAJFINANCE", name: "Bajaj Finance", sector: "Financial Services", basePrice: 7190.21, beta: 1.35, ownVol: 0.24 },
  { symbol: "TITAN", name: "Titan Company", sector: "Consumer Goods", basePrice: 3241.28, beta: 1.0, ownVol: 0.21 },
  { symbol: "ADANIENT", name: "Adani Enterprises", sector: "Conglomerate", basePrice: 2826.37, beta: 1.6, ownVol: 0.38 },
  { symbol: "SUNPHARMA", name: "Sun Pharma", sector: "Pharma", basePrice: 1168.19, beta: 0.55, ownVol: 0.19 },
  { symbol: "TATASTEEL", name: "Tata Steel", sector: "Metals", basePrice: 138.48, beta: 1.35, ownVol: 0.24 },
  { symbol: "ONGC", name: "ONGC", sector: "Oil & Gas", basePrice: 274.76, beta: 0.9, ownVol: 0.23 },
  { symbol: "NTPC", name: "NTPC", sector: "Power", basePrice: 292.29, beta: 0.8, ownVol: 0.2 }
] as const;

export type Stock = (typeof STOCKS)[number];
export type Sector = Stock["sector"];
export const SECTORS = [...new Set(STOCKS.map((stock) => stock.sector))] as Sector[];

export type Quote = {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  /** Price at midnight IST, which `change` and `changePercent` are measured from. */
  open: number;
  change: number;
  changePercent: number;
};

/** One closing price. `time` is midnight IST at the end of that day. */
export type Close = { time: number; price: number };

const SECOND = 1000;
const HOUR = 3600 * SECOND;
export const DAY = 24 * HOUR;
const IST_OFFSET = 5.5 * HOUR;

/** This market trades every day, so a year has 365 trading days, not about 250. */
export const TRADING_DAYS = 365;

const dayOf = (time: number) => Math.floor((time + IST_OFFSET) / DAY);
const midnightOf = (day: number) => day * DAY - IST_OFFSET;

/** The simulated history starts here. Nothing earlier can be asked for. */
export const HISTORY_START = Date.UTC(2023, 11, 31, 18, 30);
const FIRST_DAY = dayOf(HISTORY_START);

/** 30 December 2026, 00:00 in India: the moment when every price equals its base price. */
const ANCHOR = Date.UTC(2026, 11, 29, 18, 30);

const MARKET_VOL = 0.14;
const SECTOR_VOL = 0.1;
/** Yearly growth of a stock with a beta of 1, before the ups and downs. */
const MARKET_DRIFT = 0.11;

export const round2 = (value: number) => Math.round(value * 100) / 100;

/** A repeatable pseudo-random number between -1 and 1 for this text. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 2147483647.5 - 1;
}

/** A repeatable draw from the bell curve (mean 0, standard deviation 1). */
function normal(text: string): number {
  const u = Math.max((hash(`${text}:a`) + 1) / 2, 1e-9);
  const v = (hash(`${text}:b`) + 1) / 2;
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Glides smoothly from one random target to the next, once per period. */
function wander(seed: string, time: number, period: number): number {
  const step = Math.floor(time / period);
  const t = time / period - step;
  const from = hash(`${seed}:${step}`);
  const to = hash(`${seed}:${step + 1}`);
  return from + (to - from) * t * t * (3 - 2 * t);
}

/** Calm and stormy spells that last for weeks. Scales the market's daily moves. */
const storminess = (day: number) => Math.exp(0.55 * wander("storm", day, 40) - 0.1);

// Running totals of daily log returns, extended a day at a time as they are needed.
const totals = new Map<string, number[]>();

function totalTo(seed: string, day: number, dailyMove: (day: number) => number): number {
  let sums = totals.get(seed);
  if (!sums) totals.set(seed, (sums = [0]));
  for (let i = sums.length; i <= day - FIRST_DAY; i++) sums.push(sums[i - 1] + dailyMove(FIRST_DAY + i));
  return sums[Math.max(day - FIRST_DAY, 0)];
}

const perDay = (yearly: number) => yearly / Math.sqrt(TRADING_DAYS);

/** Log growth of a stock from the start of the history to the end of `day`. */
function growthTo(stock: Stock, day: number): number {
  const market = totalTo("market", day, (d) => perDay(MARKET_VOL) * storminess(d) * normal(`m8:${d}`));
  const sector = totalTo(stock.sector, day, (d) => perDay(SECTOR_VOL) * normal(`${stock.sector}:${d}`));
  const own = totalTo(stock.symbol, day, (d) => perDay(stock.ownVol) * normal(`${stock.symbol}:${d}`));
  const drift = (MARKET_DRIFT * (0.4 + 0.6 * stock.beta) * (day - FIRST_DAY)) / TRADING_DAYS;
  return stock.beta * market + sector + own + drift;
}

export function getStock(symbol: string): Stock | undefined {
  const wanted = symbol.toUpperCase();
  return STOCKS.find((stock) => stock.symbol === wanted);
}

function growthAt(stock: Stock, time: number): number {
  const day = dayOf(time);
  const u = (time - midnightOf(day)) / DAY;
  const from = growthTo(stock, day - 1);
  const to = growthTo(stock, day);
  // During the day the price wanders between the two closes, and meets both exactly.
  const swing = perDay(stock.beta * MARKET_VOL + stock.ownVol) * Math.sin(Math.PI * u);
  const wobble = 0.8 * wander(`${stock.symbol}:h`, time, 2 * HOUR) + 0.25 * wander(`${stock.symbol}:m`, time, 600 * SECOND);
  return from + (to - from) * u + swing * wobble + 0.0006 * wander(`${stock.symbol}:s`, time, 5 * SECOND);
}

function priceOf(stock: Stock, time: number): number {
  const at = Math.max(time, HISTORY_START + DAY);
  return round2(stock.basePrice * Math.exp(growthAt(stock, at) - growthTo(stock, dayOf(ANCHOR) - 1)));
}

/** The simulated price at any moment, or null for a stock that is not in the simulator. */
export function priceAt(symbol: string, time: number): number | null {
  const stock = getStock(symbol);
  return stock ? priceOf(stock, time) : null;
}

export function getQuote(symbol: string, now = Date.now()): Quote | null {
  const stock = getStock(symbol);
  if (!stock) return null;
  const price = priceOf(stock, now);
  const open = priceOf(stock, midnightOf(dayOf(now)));
  return {
    symbol: stock.symbol,
    name: stock.name,
    sector: stock.sector,
    price,
    open,
    change: round2(price - open),
    changePercent: round2(((price - open) / open) * 100),
  };
}

export function getAllQuotes(now = Date.now()): Quote[] {
  return STOCKS.map((stock) => getQuote(stock.symbol, now)!);
}

const closes = new Map<string, number>();

function closeOf(stock: Stock, day: number): number {
  const key = `${stock.symbol}:${day}`;
  let price = closes.get(key);
  if (price === undefined) closes.set(key, (price = priceOf(stock, midnightOf(day))));
  return price;
}

/** The last `days` closing prices, oldest first, up to the most recent midnight. */
export function getHistory(symbol: string, days: number, now = Date.now()): Close[] {
  const stock = getStock(symbol);
  if (!stock) return [];
  const last = dayOf(now);
  const first = Math.max(last - days + 1, FIRST_DAY + 1);
  return Array.from({ length: Math.max(last - first + 1, 0) }, (_, i) => ({
    time: midnightOf(first + i),
    price: closeOf(stock, first + i),
  }));
}

export const INDEX_NAME = "Tide 24";

/**
 * The market's yardstick: an index that holds all 24 stocks in equal amounts and
 * is rebalanced daily. It is worth 1,000 on the first day returned.
 */
export function getIndexHistory(days: number, now = Date.now()): Close[] {
  const all = STOCKS.map((stock) => getHistory(stock.symbol, days, now));
  let level = 1000;
  return all[0].map(({ time }, i) => {
    if (i > 0) level *= all.reduce((sum, h) => sum + h[i].price / h[i - 1].price, 0) / all.length;
    return { time, price: level };
  });
}
