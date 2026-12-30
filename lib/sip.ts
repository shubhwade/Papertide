/** Limits shared by the forms and the API. */
export const SIP_LIMITS = { maxAmount: 10_000_000, maxMonths: 600, maxReturn: 50 };

/**
 * Value of a monthly SIP after `months`, with each payment made at the start of
 * the month: P × [((1 + i)ⁿ − 1) ÷ i] × (1 + i).
 */
export function sipFutureValue(monthly: number, months: number, annualReturnPercent: number): number {
  const i = annualReturnPercent / 100 / 12;
  if (i === 0) return monthly * months;
  return monthly * (((1 + i) ** months - 1) / i) * (1 + i);
}

export function simulateSip(monthly: number, months: number, annualReturnPercent: number) {
  const series = Array.from({ length: months }, (_, index) => ({
    month: index + 1,
    value: sipFutureValue(monthly, index + 1, annualReturnPercent),
  }));
  const fv = sipFutureValue(monthly, months, annualReturnPercent);
  const totalInvested = monthly * months;
  return { fv, totalInvested, profit: fv - totalInvested, series };
}
