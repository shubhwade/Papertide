import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { repoUrl } from "@/lib/site";

const columns = [
  {
    title: "Practise",
    links: [
      { href: "/dashboard/stocks", label: "Market" },
      { href: "/dashboard/portfolio", label: "Portfolio" },
      { href: "/dashboard/sip", label: "SIP planner" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/dashboard/lessons", label: "Lessons" },
      { href: "/dashboard/labs", label: "Labs" },
      { href: "/docs", label: "Guide" },
      { href: "/docs#glossary", label: "Glossary" },
    ],
  },
  {
    title: "Papertide",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
      { href: repoUrl, label: "Source code" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="on-deep bg-deep text-on-deep">
      <div className="site-width grid gap-x-8 gap-y-12 pb-10 pt-16 sm:grid-cols-3 lg:grid-cols-[1.7fr_1fr_1fr_1fr] lg:pt-20">
        <div className="sm:col-span-3 lg:col-span-1">
          <LogoMark size={52} className="-ml-[6.5px]" />
          <p className="mt-6 max-w-[19rem] text-[1.05rem] leading-relaxed text-soft-deep">A practice account for the stock market. Free, and open source.</p>
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="text-[15px] font-medium tracking-normal">{column.title}</h2>
            <ul className="mt-3">
              {column.links.map((link) => (
                <li key={link.href}><Link href={link.href} className="inline-block py-1.5 text-soft-deep underline-offset-4 transition-colors hover:text-on-deep hover:underline">{link.label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="site-width pb-10">
        <p className="border-t border-line-deep pt-6 text-sm leading-relaxed text-soft-deep">
          Prices in Papertide are simulated, and the companies are not involved. It teaches investing and does not give investment advice.
        </p>
      </div>
    </footer>
  );
}
