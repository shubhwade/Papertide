"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

const links = [
  { href: "/#how", label: "How it works" },
  { href: "/docs", label: "Guide" },
  { href: "/about", label: "About" },
];

/** `overlay` lets the page's hero show through until the visitor scrolls. */
export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const clear = overlay && !scrolled && !open;

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 40);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  const actions = user ? (
    <Link href="/dashboard" className={cn("btn", clear ? "bg-on-hero text-hero hover:bg-mark hover:text-deep" : "bg-brand text-on-brand hover:bg-ink hover:text-ground")}>Open your account</Link>
  ) : (
    <>
      <Link href="/login" className="px-2 py-2.5 text-[15px] underline-offset-4 hover:underline">Log in</Link>
      <Link href="/signup" className={cn("btn", clear ? "bg-on-hero text-hero hover:bg-mark hover:text-deep" : "bg-brand text-on-brand hover:bg-ink hover:text-ground")}>Start free</Link>
    </>
  );

  return (
    <header className={cn("inset-x-0 top-0 z-50 transition-colors duration-200", overlay ? "fixed" : "sticky", clear ? "text-on-hero" : "border-b border-line bg-ground/95 text-ink backdrop-blur-md")}>
      <div className="site-width flex h-[72px] items-center justify-between gap-6">
        <Link href="/" aria-label="Papertide home" onClick={() => setOpen(false)}><Logo /></Link>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[15px] md:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined} className="underline-offset-[6px] hover:underline aria-[current]:underline">{link.label}</Link>
          ))}
        </nav>
        <div className="hidden items-center gap-4 md:flex">{actions}</div>
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} className="-mr-2.5 flex h-11 w-11 items-center justify-center md:hidden">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open && (
        <div className="site-width flex h-[calc(100dvh-72px)] flex-col justify-between pb-8 pt-4 md:hidden">
          <nav aria-label="Main">
            {links.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className="block border-b border-line py-5 text-[1.7rem] font-semibold tracking-[-0.03em]">{link.label}</Link>
            ))}
          </nav>
          <div className="flex items-center justify-between">{actions}</div>
        </div>
      )}
    </header>
  );
}
