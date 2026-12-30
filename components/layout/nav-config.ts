import { STOCKS } from "@/lib/market";

export type NavItem = { href: string; label: string; /** One line shown in search. */ hint: string };

export const navGroups: { title: string | null; items: NavItem[] }[] = [
  {
    title: null,
    items: [{ href: "/dashboard", label: "Overview", hint: "Your account, its risk and your next step" }],
  },
  {
    title: "Invest",
    items: [
      { href: "/dashboard/stocks", label: "Market", hint: "All 24 stocks, with risk and return" },
      { href: "/dashboard/portfolio", label: "Portfolio", hint: "Holdings, where the risk comes from, stress tests" },
      { href: "/dashboard/sip", label: "SIP planner", hint: "The range of outcomes for monthly investing" },
      { href: "/dashboard/funds", label: "Compare plans", hint: "What fees and returns do to different plans" },
    ],
  },
  {
    title: "Learn",
    items: [
      { href: "/dashboard/lessons", label: "Lessons", hint: "30 lessons from first share to options" },
      { href: "/dashboard/labs", label: "Labs", hint: "Working models: DCF, bonds, options and more" },
      { href: "/dashboard/quiz", label: "Quizzes", hint: "Check what you learned" },
      { href: "/dashboard/ai", label: "Copilot", hint: "Ask about investing or your portfolio" },
    ],
  },
  {
    title: "Progress",
    items: [
      { href: "/dashboard/challenges", label: "Challenges", hint: "Goals that earn points" },
      { href: "/dashboard/leaderboard", label: "Leaderboard", hint: "See how you rank" },
      { href: "/dashboard/certificates", label: "Certificates", hint: "Yours, and courses elsewhere" },
    ],
  },
];

export const accountItems: NavItem[] = [
  { href: "/dashboard/profile", label: "Profile", hint: "Your account and progress" },
  { href: "/docs", label: "Help", hint: "Guides and a glossary" },
];

export const searchItems: NavItem[] = [
  ...navGroups.flatMap((group) => group.items),
  ...accountItems,
  { href: "/docs#glossary", label: "Glossary", hint: "Finance words in plain English" },
  ...STOCKS.map((stock) => ({
    href: `/dashboard/stocks/${stock.symbol}`,
    label: stock.symbol,
    hint: `${stock.name}, ${stock.sector}`,
  })),
];

export function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
