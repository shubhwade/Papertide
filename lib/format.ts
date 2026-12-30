const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const wholeRupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** ₹1,00,000.00 */
export const formatINR = (value: number) => rupees.format(value);

/** ₹1,00,000 */
export const formatWholeINR = (value: number) => wholeRupees.format(value);
