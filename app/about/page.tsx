import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/site/marketing-shell";
import { PublicHead, Row } from "@/components/site/page-parts";
import { repoUrl } from "@/lib/site";

export const metadata: Metadata = { title: "About", description: "Why Papertide exists, and what it does and does not do." };

export default function AboutPage() {
  return (
    <MarketingShell>
      <main>
        <PublicHead title="Practice should come before money">Most people learn to invest by losing some. Papertide is a place to make those mistakes first.</PublicHead>
        <div className="site-width pb-24">
          <Row title="What it is">
            <p>A practice account for the Indian stock market, with 30 lessons and eight working models beside it. You trade with virtual money at simulated prices.</p>
            <p>The figures are the ones an analyst would look at: volatility, beta, correlation, drawdown, the range of outcomes. Each comes with a sentence that says what it means for you.</p>
          </Row>
          <Row title="What it isn't">
            <p>It is not a broker, and it does not give investment advice. The prices are not market prices. Doing well here does not mean that you will do well with real money, where fear is stronger and costs are real.</p>
          </Row>
          <Row title="Open source">
            <p>The code is free to read, use and change under the MIT licence, including the market model and every calculation. <a href={repoUrl} className="link text-ink">See it on GitHub</a>.</p>
          </Row>
          <Link href="/signup" className="btn-primary min-h-[54px] px-6 text-base">Open a practice account</Link>
        </div>
      </main>
    </MarketingShell>
  );
}
