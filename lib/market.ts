// The simulated market. A price depends only on the stock and the time, so the
// browser and the server always agree on it without any network calls or storage.

export const STOCKS = [
  { symbol: "RELIANCE", name: "Reliance Industries", sector: "Oil & Gas", basePrice: 2450 },
  { symbol: "TCS", name: "Tata Consultancy Services", sector: "IT", basePrice: 3650 },
  { symbol: "INFY", name: "Infosys", sector: "IT", basePrice: 1520 },
  { symbol: "HDFCBANK", name: "HDFC Bank", sector: "Banking", basePrice: 1680 },
  { symbol: "ICICIBANK", name: "ICICI Bank", sector: "Banking", basePrice: 1050 },
  { symbol: "KOTAKBANK", name: "Kotak Mahindra Bank", sector: "Banking", basePrice: 1780 },
  { symbol: "SBIN", name: "State Bank of India", sector: "Banking", basePrice: 620 },
  { symbol: "BHARTIARTL", name: "Bharti Airtel", sector: "Telecom", basePrice: 1150 },
  { symbol: "ITC", name: "ITC Limited", sector: "FMCG", basePrice: 455 },
  { symbol: "HINDUNILVR", name: "Hindustan Unilever", sector: "FMCG", basePrice: 2520 },
  { symbol: "LT", name: "Larsen & Toubro", sector: "Infrastructure", basePrice: 3280 },
  { symbol: "AXISBANK", name: "Axis Bank", sector: "Banking", basePrice: 1120 },
  { symbol: "WIPRO", name: "Wipro", sector: "IT", basePrice: 480 },
  { symbol: "HCLTECH", name: "HCL Technologies", sector: "IT", basePrice: 1420 },
  { symbol: "ASIANPAINT", name: "Asian Paints", sector: "Consumer Goods", basePrice: 2850 },
  { symbol: "MARUTI", name: "Maruti Suzuki", sector: "Automobile", basePrice: 10500 },
  { symbol: "TATAMOTORS", name: "Tata Motors", sector: "Automobile", basePrice: 780 },
  { symbol: "BAJFINANCE", name: "Bajaj Finance", sector: "Financial Services", basePrice: 6800 },
  { symbol: "TITAN", name: "Titan Company", sector: "Consumer Goods", basePrice: 3150 },
  { symbol: "ADANIENT", name: "Adani Enterprises", sector: "Conglomerate", basePrice: 2650 },
  { symbol: "SUNPHARMA", name: "Sun Pharma", sector: "Pharma", basePrice: 1180 },
  { symbol: "TATASTEEL", name: "Tata Steel", sector: "Metals", basePrice: 135 },
  { symbol: "ONGC", name: "ONGC", sector: "Oil & Gas", basePrice: 265 },
  { symbol: "NTPC", name: "NTPC", sector: "Power", basePrice: 320 }
] as const;

export type Stock = (typeof STOCKS)[number];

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

const SECOND = 1000;
const HOUR = 3600 * SECOND;
const DAY = 24 * HOUR;
const IST_OFFSET = 5.5 * HOUR;

// Each layer moves the price up or down by at most `size` (as a fraction), reaching
// a new target every `period`. Together: long trends, daily swings and small ticks.
const LAYERS = [
  { period: 45 * DAY, size: 0.12 },
  { period: 9 * DAY, size: 0.05 },
  { period: DAY, size: 0.015 },
  { period: HOUR, size: 0.004 },
  { period: 5 * SECOND, size: 0.001 },
];

/** Largest possible distance from the base price, as a fraction. */
export const MAX_MOVE = LAYERS.reduce((sum, layer) => sum + layer.size, 0);

export const round2 = (value: number) => Math.round(value * 100) / 100;

/** A repeatable pseudo-random number between -1 and 1 for this text. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 2147483647.5 - 1;
}

/** Glides smoothly from one random target to the next, once per period. */
function wander(seed: string, time: number, period: number): number {
  const step = Math.floor(time / period);
  const t = time / period - step;
  const from = hash(`${seed}:${step}`);
  const to = hash(`${seed}:${step + 1}`);
  return from + (to - from) * t * t * (3 - 2 * t);
}

export function getStock(symbol: string): Stock | undefined {
  const wanted = symbol.toUpperCase();
  return STOCKS.find((stock) => stock.symbol === wanted);
}

function priceOf(stock: Stock, time: number): number {
  const move = LAYERS.reduce(
    (sum, { period, size }) => sum + size * wander(`${stock.symbol}:${period}`, time, period),
    0
  );
  return round2(stock.basePrice * (1 + move));
}

export function getQuote(symbol: string, now = Date.now()): Quote | null {
  const stock = getStock(symbol);
  if (!stock) return null;
  const midnight = Math.floor((now + IST_OFFSET) / DAY) * DAY - IST_OFFSET;
  const price = priceOf(stock, now);
  const open = priceOf(stock, midnight);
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
