const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
const wholeRupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** ₹1,00,000.00 */
export const formatINR = (value: number) => rupees.format(value);

/** ₹1,00,000 */
export const formatWholeINR = (value: number) => wholeRupees.format(value);

/** A loss given as a positive number: −₹1,054, or ₹0. */
export const formatLoss = (value: number) => (Math.round(value) ? "−" : "") + formatWholeINR(value);

/** ₹12.5 lakh, ₹3.2 crore. Amounts under a lakh stay in full. */
export function formatShortINR(value: number): string {
  const size = Math.abs(value);
  if (size < 1e5) return wholeRupees.format(value);
  const [unit, name] = size < 1e7 ? [1e5, "lakh"] : [1e7, "crore"];
  const amount = value / unit;
  return `₹${amount.toLocaleString("en-IN", { maximumFractionDigits: Math.abs(amount) < 10 ? 2 : 1 })} ${name}`;
}

/** ₹12.5L, ₹3.2Cr, for chart axes. */
export const formatAxisINR = (value: number) =>
  Math.abs(value) >= 1e7 ? `₹${+(value / 1e7).toFixed(2)}Cr` : Math.abs(value) >= 1e5 ? `₹${+(value / 1e5).toFixed(2)}L` : `₹${Math.round(value).toLocaleString("en-IN")}`;

/** 0.1234 becomes 12.3% */
export const formatPercent = (fraction: number, digits = 1) =>
  `${(fraction * 100).toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace("-", "−")}%`;

/** The same with a plus sign for gains. */
export const formatChange = (fraction: number, digits = 1) => (fraction > 0 ? "+" : "") + formatPercent(fraction, digits);

const zone = { timeZone: "Asia/Kolkata" } as const;
const dayMonth = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", ...zone });
const monthYear = new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric", ...zone });
const fullDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", ...zone });

type When = number | string | Date;
export const formatDay = (when: When) => dayMonth.format(new Date(when));
export const formatMonth = (when: When) => monthYear.format(new Date(when));
export const formatDate = (when: When) => fullDate.format(new Date(when));

/** BEGINNER becomes Beginner. */
export const titleCase = (word: string) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
