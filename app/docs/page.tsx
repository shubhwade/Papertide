import type { Metadata } from "next";
import Link from "next/link";
import { LABS } from "@/components/labs/catalog";
import { MarketingShell } from "@/components/site/marketing-shell";
import { PublicHead, Row } from "@/components/site/page-parts";
import { formatWholeINR } from "@/lib/format";
import { STOCKS } from "@/lib/market";
import { sipFutureValue } from "@/lib/sip";
import { Glossary } from "./glossary";

export const metadata: Metadata = {
  title: "Guide",
  description: "How to use Papertide: your first trade, reading your risk, planning a SIP, and a glossary of finance words in plain English.",
};

const contents = [
  ["start", "Start here"], ["trading", "Placing a trade"], ["risk", "Reading your risk"], ["sip", "Planning a SIP"],
  ["labs", "Labs"], ["progress", "Lessons, quizzes and points"], ["copilot", "Copilot"], ["prices", "Where prices come from"],
  ["glossary", "Glossary"], ["help", "When something goes wrong"],
];

const firstSteps = [
  { title: "Open an account", text: "Use Google, GitHub, or a Gmail address and a password.", href: "/signup" },
  { title: "Read one lesson", text: "“What is the Stock Market?” takes a few minutes.", href: "/dashboard/lessons" },
  { title: "Buy something small", text: "Choose a company you know. A few shares are enough.", href: "/dashboard/stocks" },
  { title: "Come back tomorrow", text: "See what moved, and whether it was your company or the whole market.", href: "/dashboard/portfolio" },
];

const figures = [
  ["Volatility", "How far your account tends to swing in a year. Cash lowers it."],
  ["Beta", "How far you move when the market moves 1%."],
  ["A bad day", "The loss you should expect to pass on about 1 day in 20."],
  ["Share of risk", "Which holding causes the swings. It is often not the largest one."],
  ["Works like", "How many equal holdings would spread risk as well as yours do."],
];

const problems = [
  ["“Only @gmail.com addresses are allowed”", "Signing up by email needs a Gmail address for now. You can also use Google or GitHub."],
  ["I was sent back to the log in page", "Your session ended. Log in again. Your account and progress are kept."],
  ["My order did not go through", "Check that you have enough cash to buy, or enough shares to sell."],
  ["Can I start over?", "There is no reset button. You can sell everything and begin again with the cash you have."],
];

export default function GuidePage() {
  return (
    <MarketingShell>
      <main>
        <PublicHead title="How Papertide works">Read the first part and you can start. The rest is here for when you need it.</PublicHead>
        <div className="site-width pb-24">
          <nav aria-label="On this page" className="mb-14 flex flex-wrap gap-x-7 gap-y-2.5 text-[15px]">
            {contents.map(([id, label]) => <a key={id} href={`#${id}`} className="link">{label}</a>)}
          </nav>

          <Row id="start" title="Start here">
            <p>You begin with <strong>₹1,00,000 of virtual money</strong>. None of it is real, so the worst that can happen is that you learn something.</p>
            <ol>
              {firstSteps.map((step) => (
                <li key={step.title}>
                  <Link href={step.href} className="group block border-b border-line py-4">
                    <span className="block text-[1.15rem] font-semibold tracking-[-0.02em] text-ink underline-offset-4 group-hover:underline">{step.title}</span>
                    <span>{step.text}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </Row>

          <Row id="trading" title="Placing a trade">
            <p>Open <strong>Market</strong>, choose one of the {STOCKS.length} companies, and enter how many shares you want. Before you confirm, the order form shows what the trade does to your account:</p>
            <ul className="list-disc space-y-2 pl-5">
              <li>how much cash you have left</li>
              <li>how your yearly swing changes</li>
              <li>how much of your account would sit in that one company</li>
            </ul>
            <p>You can also size an order from risk. Say how much you are willing to lose and at what price you would sell, and it works out the number of shares.</p>
            <p>Orders fill at once at the current price. The charges you would pay in real life are listed, but not taken from your balance.</p>
          </Row>

          <Row id="risk" title="Reading your risk">
            <p>Your <strong>Portfolio</strong> page measures how today&apos;s holdings would have moved over the past year.</p>
            <dl>
              {figures.map(([name, text]) => (
                <div key={name} className="gap-8 border-b border-line py-3.5 sm:grid sm:grid-cols-[11rem_1fr]"><dt className="font-medium text-ink">{name}</dt><dd>{text}</dd></div>
              ))}
            </dl>
            <p>The stress test shows what a crash would cost. The past year may hold no crash at all, so it is worth a look even when everything seems calm.</p>
          </Row>

          <Row id="sip" title="Planning a SIP">
            <p>Most calculators show one number. {formatWholeINR(5000)} a month for 10 years at 12% comes to {formatWholeINR(sipFutureValue(5000, 120, 12))}, but only if every month is average, and none are.</p>
            <p>The <strong>SIP planner</strong> runs your plan through 1,000 possible futures and shows the range. Give it a goal and it tells you the chance of reaching it, and what to pay in for better odds. <strong>Compare plans</strong> puts several side by side and shows what a fee costs over the years.</p>
          </Row>

          <Row id="labs" title="Labs">
            <p>A lab is a working model of one idea. Move the numbers and watch the answer change.</p>
            <ul>
              {LABS.map((lab) => (
                <li key={lab.slug}><Link href={`/dashboard/labs/${lab.slug}`} className="group block gap-8 border-b border-line py-3.5 sm:grid sm:grid-cols-[13rem_1fr]"><span className="block font-medium text-ink underline-offset-4 group-hover:underline">{lab.title}</span><span>{lab.question}</span></Link></li>
              ))}
            </ul>
          </Row>

          <Row id="progress" title="Lessons, quizzes and points">
            <p>There are 30 lessons, ten at each level, and each earns 10 points once. The first time you pass a quiz you get 100 points and a certificate with its own link. Challenges add between 50 and 300 points, and keep count by themselves once you join.</p>
            <p>The leaderboard ranks everyone by account value, points or challenges. It can show your name.</p>
          </Row>

          <Row id="copilot" title="Copilot">
            <p>Ask it what a word means, or about your own account. It sees your virtual holdings and their risk. When the AI service is not available, it answers from your account figures instead and says so.</p>
            <p>It can be wrong. Use it to learn, not to decide about real money.</p>
          </Row>

          <Row id="prices" title="Where prices come from">
            <p>Prices are <strong>simulated</strong>. They come from a model in which each company moves with the whole market, with its sector and on its own. So banks tend to fall together, steel swings more than soap, and some days are far worse than usual.</p>
            <p>The simulated market never closes. Prices have nothing to do with what these companies trade at today, and the companies are not involved.</p>
          </Row>

          <Row id="glossary" title="Glossary"><Glossary /></Row>

          <Row id="help" title="When something goes wrong">
            <dl className="space-y-5">
              {problems.map(([question, reply]) => <div key={question}><dt className="font-medium text-ink">{question}</dt><dd>{reply}</dd></div>)}
            </dl>
            <p>Still stuck? <Link href="/contact" className="link text-ink">Write to us</Link>.</p>
          </Row>
        </div>
      </main>
    </MarketingShell>
  );
}
