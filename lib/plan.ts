// Monthly investing with uncertain returns. A single "12% a year" line hides how wide
// the outcomes are, so this runs the same plan through many possible markets.

export type Plan = {
  /** Money already saved, in rupees. */
  start: number;
  monthly: number;
  /** How much the monthly amount rises each year, 0.1 for 10%. */
  stepUp: number;
  years: number;
  /** Average yearly return before fees, 0.12 for 12%. */
  meanReturn: number;
  /** Yearly volatility, 0.15 for 15%. */
  volatility: number;
  /** Yearly fund fee, 0.01 for 1%. */
  fee: number;
  /** Yearly inflation. Results are in today's rupees when this is above 0. */
  inflation: number;
};

export type Outcomes = {
  /** One entry for the start and each year end. */
  years: number[];
  /** Money paid in so far, including the opening amount. In today's rupees, like the results. */
  paid: number[];
  p10: number[];
  p25: number[];
  p50: number[];
  p75: number[];
  p90: number[];
  /** Every simulated final value, smallest first. */
  finals: number[];
  /** Growth of the opening money and of each ₹1 a month, for each simulated market. */
  growth: { start: number; monthly: number }[];
};

export const PATHS = 1000;
const SEED = 20_260_101;

/** Repeatable random numbers from 0 to 1 (mulberry32), so a plan always gives the same answer. */
function randomFrom(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const MAX_MONTHS = 600;
let shocks: Float32Array | null = null;

/**
 * Normal random numbers, one row of months for each path. Odd rows mirror the row before
 * them, so the average is exactly 0. Every plan uses the same rows, which makes two plans
 * comparable: only the plan differs, never the luck.
 */
function getShocks() {
  if (shocks) return shocks;
  const random = randomFrom(SEED);
  shocks = new Float32Array(PATHS * MAX_MONTHS);
  for (let path = 0; path < PATHS; path += 2) {
    for (let m = 0; m < MAX_MONTHS; m++) {
      const z = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
      shocks[path * MAX_MONTHS + m] = z;
      shocks[(path + 1) * MAX_MONTHS + m] = -z;
    }
  }
  return shocks;
}

const at = (sorted: Float64Array | number[], p: number) => {
  const i = (sorted.length - 1) * p;
  const low = Math.floor(i);
  return sorted[low] + (sorted[Math.ceil(i)] - sorted[low]) * (i - low);
};

/** Payments go in at the start of each month. Yearly returns are lognormal around `meanReturn`. */
export function simulatePlan(plan: Plan): Outcomes {
  const months = Math.min(Math.max(Math.round(plan.years * 12), 1), MAX_MONTHS);
  const z = getShocks();
  const net = Math.max((1 + plan.meanReturn) * (1 - plan.fee), 0.01);
  const drift = Math.log(net) / 12 - plan.volatility ** 2 / 24;
  const spread = plan.volatility / Math.sqrt(12);
  const years = Math.ceil(months / 12);
  const table = Array.from({ length: years + 1 }, () => new Float64Array(PATHS));
  const growth: Outcomes["growth"] = [];
  const deflate = (month: number) => (1 + plan.inflation) ** (-month / 12);

  for (let path = 0; path < PATHS; path++) {
    let start = 1;
    let monthly = 0;
    table[0][path] = plan.start;
    for (let m = 0; m < months; m++) {
      const move = Math.exp(drift + spread * z[path * MAX_MONTHS + m]);
      start *= move;
      monthly = (monthly + (1 + plan.stepUp) ** Math.floor(m / 12)) * move;
      if ((m + 1) % 12 === 0 || m === months - 1) {
        table[Math.ceil((m + 1) / 12)][path] = (plan.start * start + plan.monthly * monthly) * deflate(m + 1);
      }
    }
    growth.push({ start: start * deflate(months), monthly: monthly * deflate(months) });
  }
  const sorted = table.map((row) => row.sort());
  const paid = [plan.start];
  for (let year = 1; year <= years; year++) {
    const first = (year - 1) * 12;
    let worth = 0;
    for (let m = first; m < Math.min(first + 12, months); m++) worth += deflate(m);
    paid.push(paid[year - 1] + plan.monthly * (1 + plan.stepUp) ** (year - 1) * worth);
  }
  const band = (p: number) => sorted.map((row) => at(row, p));
  return {
    years: sorted.map((_, i) => i), paid,
    p10: band(0.1), p25: band(0.25), p50: band(0.5), p75: band(0.75), p90: band(0.9),
    finals: Array.from(sorted[years]), growth,
  };
}

/** Share of the simulated markets in which the plan ends at or above `goal`. */
export const chanceOf = (outcomes: Outcomes, goal: number) =>
  outcomes.finals.filter((value) => value >= goal).length / outcomes.finals.length;

/** The same chance for a different monthly amount, without running the markets again. */
export const chanceWith = (outcomes: Outcomes, start: number, monthly: number, goal: number) =>
  outcomes.growth.filter((g) => start * g.start + monthly * g.monthly >= goal).length / outcomes.growth.length;

/** The monthly amount that reaches `goal` in `chance` of the simulated markets. */
export function monthlyFor(outcomes: Outcomes, start: number, goal: number, chance: number): number {
  const needed = outcomes.growth.map((g) => Math.max(goal - start * g.start, 0) / g.monthly).sort((a, b) => a - b);
  return needed[Math.min(Math.max(Math.ceil(chance * needed.length) - 1, 0), needed.length - 1)];
}
