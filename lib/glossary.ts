export type Term = { word: string; meaning: string; /** Other ways people ask for it. */ also?: string[] };

export const GLOSSARY: Term[] = [
  { word: "Average price", meaning: "What you paid per share, averaged over every time you bought it." },
  { word: "Bear market", meaning: "A long fall in prices, usually 20% or more from the last high." },
  { word: "Beta", meaning: "How far something tends to move when the market moves 1%. A beta of 1.3 means about 1.3%." },
  { word: "Bond", meaning: "A loan to a government or company that pays interest and returns the amount at the end.", also: ["bonds"] },
  { word: "Bull market", meaning: "A long rise in prices." },
  { word: "CAGR", meaning: "Compound annual growth rate. The steady yearly rate that would take you from the first value to the last." },
  { word: "Compounding", meaning: "Earning returns on your earlier returns. It is slow at first and most of the growth comes late.", also: ["compound interest"] },
  { word: "Correlation", meaning: "How closely two things move together, from −1 (opposite) to 1 (in step). Low correlation is what makes spreading out work." },
  { word: "Discounted cash flow", meaning: "A company valued as the cash it will make, with later cash counted for less.", also: ["dcf"] },
  { word: "Diversification", meaning: "Holding things that don't fall together, so one bad result hurts less.", also: ["diversify", "diversified"] },
  { word: "Dividend", meaning: "Part of a company's profit paid to its shareholders, usually in cash." },
  { word: "Drawdown", meaning: "The fall from a high point to a later low point. It is what a loss feels like while you hold on." },
  { word: "Duration", meaning: "How sensitive a bond is to interest rates. At a duration of 7, a 1 point rise in rates costs about 7%." },
  { word: "Emergency fund", meaning: "Three to six months of spending kept somewhere safe and easy to reach, before you invest." },
  { word: "Expense ratio", meaning: "The share of your money a fund takes each year as its fee." },
  { word: "Futures", meaning: "An agreement to buy or sell at a set price on a later date. You put down a small part of the value, so gains and losses are multiplied.", also: ["future contract"] },
  { word: "Index", meaning: "A number that follows a group of shares. The Nifty 50 follows 50 companies on the NSE and the Sensex 30 on the BSE.", also: ["nifty", "sensex"] },
  { word: "Index fund", meaning: "A fund that copies an index at low cost instead of picking shares.", also: ["etf"] },
  { word: "Liquidity", meaning: "How quickly you can turn something into cash without lowering its price." },
  { word: "Long-term capital gain", meaning: "Profit on listed shares held for more than 12 months. The part above ₹1,25,000 a year is taxed at 12.5%, plus cess.", also: ["ltcg", "tax"] },
  { word: "Market cap", meaning: "Share price times the number of shares. The market's price for the whole company.", also: ["market capitalisation"] },
  { word: "Mutual fund", meaning: "Money from many people, invested together by a manager." },
  { word: "Option", meaning: "The right, but not the duty, to buy (a call) or sell (a put) at a set price. The buyer pays a premium for it.", also: ["options", "call option", "put option"] },
  { word: "P/E ratio", meaning: "Share price divided by a year's earnings per share. It is what you pay for each ₹1 of profit.", also: ["pe ratio", "price to earnings", "p/e"] },
  { word: "Realised gain", meaning: "Profit that became yours when you sold. Until then it is unrealised and can still change." },
  { word: "Rupee cost averaging", meaning: "Investing the same amount each month, so you buy more units when prices are low." },
  { word: "Share", meaning: "A small piece of a company. Its owners share the profits and the losses.", also: ["stock", "equity"] },
  { word: "Sharpe ratio", meaning: "Return above a safe rate, divided by volatility. It asks how well you were paid for the risk." },
  { word: "Short-term capital gain", meaning: "Profit on listed shares held for 12 months or less. It is taxed at 20%, plus cess.", also: ["stcg"] },
  { word: "SIP", meaning: "Systematic investment plan. A fixed amount invested every month, usually in a mutual fund.", also: ["systematic investment"] },
  { word: "Stop-loss", meaning: "An order that sells if the price falls to a level you chose before you bought.", also: ["stop loss"] },
  { word: "Value at risk", meaning: "A loss you would expect to pass on only about 1 day in 20. It says nothing about how bad that day gets.", also: ["var"] },
  { word: "Volatility", meaning: "How much a price swings in a year. At 25%, about two years in three end within 25% of the average result." },
];

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The most specific term that a question mentions as a whole word. */
export function findTerm(question: string): Term | undefined {
  const text = question.toLowerCase();
  let best: { term: Term; length: number } | undefined;
  for (const term of GLOSSARY) {
    for (const name of [term.word, ...(term.also ?? [])]) {
      if (new RegExp(`(^|[^a-z])${escape(name.toLowerCase())}s?($|[^a-z])`).test(text) && (!best || name.length > best.length)) best = { term, length: name.length };
    }
  }
  return best?.term;
}
