"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Menu, Search, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { useQuotes } from "@/hooks/use-quotes";
import { useAuth } from "@/lib/auth-context";
import { formatWholeINR } from "@/lib/format";
import { mean } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { Signed } from "@/components/app/parts";
import { accountItems, isActive, navGroups, type NavItem } from "./nav-config";
import { SearchDialog } from "./search";

function NavLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const active = isActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex min-h-[44px] items-center px-6 text-[15px] transition-colors lg:min-h-[36px]",
        active ? "font-medium text-on-deep" : "text-soft-deep hover:text-on-deep"
      )}
    >
      {active && <span className="absolute inset-y-1.5 left-0 w-[3px] bg-mark" />}
      {item.label}
    </Link>
  );
}

function Nav({ pathname }: { pathname: string }) {
  const { user, logout } = useAuth();
  return (
    <>
      <nav aria-label="Main" className="no-scrollbar flex-1 space-y-6 overflow-y-auto py-2">
        {navGroups.map((group) => (
          <div key={group.title}>
            {group.title && <div className="px-6 pb-1.5 text-sm text-soft-deep/70">{group.title}</div>}
            {group.items.map((item) => <NavLink key={item.href} item={item} pathname={pathname} />)}
          </div>
        ))}
      </nav>
      <div className="border-t border-line-deep py-3">
        {accountItems.map((item) => <NavLink key={item.href} item={item} pathname={pathname} />)}
        <div className="flex items-center justify-between gap-3 px-6 pt-2">
          <div className="min-w-0">
            <div className="truncate text-[15px] font-medium">{user?.name || user?.email}</div>
            <div className="text-sm tabular-nums text-soft-deep">{(user?.totalPoints ?? 0).toLocaleString("en-IN")} points</div>
          </div>
          <button onClick={logout} className="shrink-0 py-2 text-sm text-soft-deep underline-offset-4 hover:text-on-deep hover:underline">Log out</button>
        </div>
      </div>
    </>
  );
}

/** The average move of all 24 stocks today. */
function MarketToday() {
  const quotes = useQuotes();
  if (!quotes.length) return <span className="h-5" />;
  return (
    <Link href="/dashboard/stocks" className="flex items-baseline gap-2 text-sm">
      <span className="text-soft">Market today</span>
      <Signed value={mean(quotes.map((q) => q.changePercent))} format={(n) => `${n.toFixed(2)}%`} className="font-medium" />
    </Link>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [searching, setSearching] = useState(false);
  // The menu belongs to the page it was opened on, so it closes on navigation.
  const [menuOn, setMenuOn] = useState<string | null>(null);
  const menu = menuOn === pathname;

  return (
    <div className="lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <a href="#content" className="fixed left-4 top-[-80px] z-50 bg-brand px-4 py-3 text-on-brand focus:top-3">Skip to content</a>
      <aside className="on-deep sticky top-0 hidden h-screen flex-col bg-deep text-on-deep lg:flex">
        <Link href="/dashboard" aria-label="Papertide overview" className="px-6 pb-5 pt-6"><Logo /></Link>
        <Nav pathname={pathname} />
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-line bg-ground/95 backdrop-blur-md">
          <div className="flex h-16 items-center gap-4 px-4 sm:px-8 xl:px-12">
            <Link href="/dashboard" aria-label="Papertide overview" className="mr-auto text-ink lg:hidden"><Logo /></Link>
            <div className="mr-auto hidden lg:block"><MarketToday /></div>
            <button onClick={() => setSearching(true)} className="flex h-10 items-center gap-2.5 rounded border border-ink/25 px-3 text-sm text-soft transition-colors hover:border-ink hover:text-ink" aria-label="Search">
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden font-sans text-soft/80 sm:inline">Ctrl K</kbd>
            </button>
            {user && (
              <Link href="/dashboard/portfolio" className="hidden text-sm sm:block">
                <span className="text-soft">Cash </span>
                <span className="font-medium tabular-nums">{formatWholeINR(user.virtualBalance)}</span>
              </Link>
            )}
            <button
              onClick={() => setMenuOn(menu ? null : pathname)}
              aria-expanded={menu}
              aria-label={menu ? "Close menu" : "Open menu"}
              className="flex h-10 w-10 items-center justify-center rounded border border-ink/25 lg:hidden"
            >
              {menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </header>
        {menu && (
          <div className="on-deep fixed inset-x-0 bottom-0 top-16 z-40 flex flex-col bg-deep pb-6 text-on-deep lg:hidden">
            <Nav pathname={pathname} />
          </div>
        )}
        <main id="content" className="mx-auto max-w-[1360px] space-y-12 px-4 pb-24 pt-8 sm:px-8 sm:pt-11 xl:px-12">{children}</main>
      </div>
      <SearchDialog open={searching} onOpenChange={setSearching} />
    </div>
  );
}
