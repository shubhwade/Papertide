export type Lab = { slug: string; title: string; question: string; lessons: string[] };

export const LABS: Lab[] = [
  { slug: "company-value", title: "Value a company", question: "What is a business worth if you add up the cash it will make?", lessons: ["Valuation Methods", "Fundamental Analysis Basics", "Reading Annual Reports", "Reading Stock Quotes"] },
  { slug: "bonds", title: "Price a bond", question: "Why does a safe bond lose value when interest rates rise?", lessons: ["Bonds & Fixed Income"] },
  { slug: "two-stocks", title: "Mix two stocks", question: "How can two risky shares make a calmer pair?", lessons: ["Portfolio Construction", "Risk & Return Basics", "Sector Analysis"] },
  { slug: "indicators", title: "Test a trading signal", question: "Would following moving averages have beaten just holding on?", lessons: ["Technical Indicators", "Introduction to Technical Analysis", "Algorithmic Trading Basics", "Candlestick Patterns"] },
  { slug: "options", title: "Take apart an option", question: "What are you paying for, and when does it pay you?", lessons: ["Options Fundamentals", "Option Strategies"] },
  { slug: "futures", title: "Feel the leverage", question: "How small a move wipes out your margin?", lessons: ["Futures Trading", "Risk Management in F&O"] },
  { slug: "position-size", title: "Size a trade", question: "How much should ride on one idea, and can good rules still go broke?", lessons: ["Building a Trading System", "Intraday Trading", "Behavioral Finance"] },
  { slug: "tax", title: "Count the tax", question: "How much of a gain do you keep, and does waiting help?", lessons: ["Tax on Investments", "Dividend Investing"] },
];

/** Where a lesson can be tried out. Lessons without a lab lead to the page that uses the idea. */
export function practiceFor(lesson: string): { href: string; title: string; text: string } {
  const lab = LABS.find((item) => item.lessons.includes(lesson));
  if (lab) return { href: `/dashboard/labs/${lab.slug}`, title: lab.title, text: lab.question };
  if (/SIP|Emergency/.test(lesson)) return { href: "/dashboard/sip", title: "Plan a SIP", text: "Run a monthly plan through 1,000 possible futures." };
  if (/Fund/.test(lesson)) return { href: "/dashboard/funds", title: "Compare two funds", text: "See what a 1% fee costs over 20 years." };
  return { href: "/dashboard/stocks", title: "Try it in the market", text: "Find a company you know and look at how its price behaves." };
}
