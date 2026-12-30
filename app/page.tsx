import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MarketScene } from "@/components/landing/market-scene";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { WaveField } from "@/components/visual/wave-field";
import { STOCKS } from "@/lib/market";
import { STARTING_BALANCE } from "@/lib/portfolio";
import { formatWholeINR } from "@/lib/format";

const numbers = [
  { value: formatWholeINR(STARTING_BALANCE), label: "of virtual money to start with" },
  { value: String(STOCKS.length), label: "well-known Indian companies to trade" },
  { value: "30", label: "lessons, from your first share to options" },
  { value: "₹0", label: "to use it, and nothing real to lose" },
];

const steps = [
  { title: "Learn one idea", text: "Short lessons explain a share, a SIP or a balance sheet in plain words. Labs let you move the numbers yourself." },
  { title: "Try it with paper money", text: "Buy and sell at prices that rise and fall together, the way a market does. Before each order you see what it would do to your risk." },
  { title: "Find out why", text: "Your portfolio shows where the gains came from, which holding carries the risk, and how a crash would feel." },
];

const questions = [
  { q: "Is any of this real money?", a: "No. You start with ₹1,00,000 of virtual cash. You can't deposit or withdraw anything, and nothing is bought on an exchange." },
  { q: "Are the prices real?", a: "They are simulated. The company names are familiar, but the prices come from a model built for teaching, in which stocks move with the market, with their sector and on their own." },
  { q: "Do I need to know anything first?", a: "No. The first ten lessons assume nothing, and every figure in the app says what it means." },
  { q: "Will it tell me what to buy?", a: "No. It teaches you how to judge an investment. It does not give advice about real ones." },
];

export default function LandingPage() {
  return (
    <>
      <SiteHeader overlay />
      <main>
        <section className="relative isolate overflow-hidden bg-hero text-on-hero">
          <div className="absolute inset-0 -z-10"><WaveField /></div>
          <div className="site-width flex min-h-[max(100svh,640px)] flex-col justify-end pb-12 pt-32 sm:pb-16">
            <h1 className="text-[clamp(3.1rem,8.7vw,8.8rem)] font-semibold leading-[0.92] tracking-[-0.055em]">Learn the market<br />on paper first.</h1>
            <div className="mt-8 flex flex-wrap items-end justify-between gap-x-16 gap-y-8">
              <p className="hero-text max-w-[33rem] text-[1.15rem] leading-relaxed text-soft-hero sm:text-[1.25rem]">
                Papertide is a practice account for the stock market. Trade with virtual money, see what every move does, and learn the reason behind it.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/signup" className="btn-hero">Start practising <ArrowRight className="h-[18px] w-[18px]" /></Link>
                <Link href="#how" className="btn-hero-line">How it works</Link>
              </div>
            </div>
          </div>
        </section>

        <section className="site-width py-20 sm:py-28">
          <dl className="grid grid-cols-2 gap-x-8 gap-y-12 lg:grid-cols-4">
            {numbers.map((item) => (
              <div key={item.label} className="flex flex-col-reverse justify-end border-t border-ink/80 pt-5">
                <dt className="mt-3 max-w-[15rem] leading-snug text-soft">{item.label}</dt>
                <dd className="text-[clamp(2.2rem,4.4vw,3.9rem)] font-semibold leading-none tracking-[-0.055em] tabular-nums">{item.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="site-width pb-24 sm:pb-32">
          <h2 className="max-w-[17ch] text-[clamp(2.2rem,5vw,4.4rem)] font-semibold leading-[0.98] tracking-[-0.05em]">A year in the market takes a minute here.</h2>
          <p className="mb-14 mt-6 max-w-xl text-[1.15rem] leading-relaxed text-soft">Pick a company and follow what happened. Holding on is the part no textbook can teach.</p>
          <MarketScene />
        </section>

        <section id="how" className="border-t border-line bg-inset">
          <div className="site-width grid gap-x-16 gap-y-12 py-24 sm:py-32 lg:grid-cols-[1fr_1.45fr]">
            <h2 className="text-[clamp(2.2rem,5vw,4.4rem)] font-semibold leading-[0.98] tracking-[-0.05em]">Read it.<br />Trade it.<br />Understand it.</h2>
            <ol>
              {steps.map((step) => (
                <li key={step.title} className="border-t border-ink/20 py-8 first:border-ink/80 sm:grid sm:grid-cols-[15rem_1fr] sm:gap-10">
                  <h3 className="text-[1.35rem] font-semibold leading-snug tracking-[-0.03em]">{step.title}</h3>
                  <p className="mt-3 text-[1.08rem] leading-relaxed text-soft sm:mt-0">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="site-width grid gap-x-16 gap-y-10 py-24 sm:py-32 lg:grid-cols-[1fr_1.45fr]">
          <h2 className="text-[clamp(1.9rem,3.4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.045em]">Fair questions</h2>
          <div>
            {questions.map((item) => (
              <details key={item.q} className="group border-t border-line last:border-b">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[1.2rem] font-medium tracking-[-0.02em] marker:hidden [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden className="shrink-0" stroke="currentColor" strokeWidth="1.5"><path d="M0 8H16" /><path d="M8 0V16" className="group-open:hidden" /></svg>
                </summary>
                <p className="max-w-2xl pb-6 text-[1.08rem] leading-relaxed text-soft">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="relative isolate overflow-hidden border-t border-line bg-hero text-on-hero">
          <div className="absolute inset-0 -z-10"><WaveField /></div>
          <div className="site-width flex min-h-[620px] flex-col items-start justify-end pb-16 pt-40">
            <h2 className="text-[clamp(2.7rem,7vw,6.6rem)] font-semibold leading-[0.94] tracking-[-0.055em]">Make your first<br />mistakes for free.</h2>
            <Link href="/signup" className="btn-hero mt-9">Open a practice account <ArrowRight className="h-[18px] w-[18px]" /></Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
