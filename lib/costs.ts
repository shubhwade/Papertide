// What an order would cost with a discount broker on the NSE. The simulator does not
// charge these; the order ticket shows them so the habit of counting them is learned.
// Rates: https://zerodha.com/charge-list, checked 30 December 2026.
export const CHARGES_CHECKED = "December 2026";

const STT = 0.001; // both sides
const EXCHANGE = 0.0000307; // both sides
const SEBI = 0.000001; // both sides, ₹10 a crore
const STAMP = 0.00015; // buying only
const GST = 0.18; // on exchange and SEBI charges
export const DEPOSITORY = 15.34; // selling only, once per stock per day

export type Charges = { tax: number; exchange: number; stamp: number; depository: number; total: number };

/** Charges on one delivery order of this value, with zero brokerage. */
export function deliveryCharges(value: number, side: "BUY" | "SELL"): Charges {
  const tax = value * STT;
  const exchange = value * (EXCHANGE + SEBI) * (1 + GST);
  const stamp = side === "BUY" ? value * STAMP : 0;
  const depository = side === "SELL" && value > 0 ? DEPOSITORY : 0;
  return { tax, exchange, stamp, depository, total: tax + exchange + stamp + depository };
}
