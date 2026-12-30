import type { Metadata } from "next";
import { MarketingShell } from "@/components/site/marketing-shell";
import { PublicHead, Row } from "@/components/site/page-parts";
import { contactEmail } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy", description: "What Papertide keeps about you, who else sees it, and how to have it deleted." };

export default function PrivacyPage() {
  return (
    <MarketingShell>
      <main>
        <PublicHead title="Privacy">What we keep, who else sees it, and how to have it deleted. Last updated in December 2026.</PublicHead>
        <div className="site-width pb-20">
          <Row title="What we collect"><p>Your name and email address, and what you do here: simulated trades, saved plans, finished lessons and quiz answers.</p></Row>
          <Row title="What other people can see"><p>Your name and scores can appear on the leaderboard. A certificate shows your name and the quiz you passed to anyone who has its link.</p></Row>
          <Row title="How we use it"><p>To run your account, to track your progress, to improve the site, and to write to you about changes and new features.</p></Row>
          <Row title="Other companies">
            <p>We may use PostHog to see how the site is used. When you ask the Copilot something, the conversation and your virtual portfolio with its risk figures are sent to Google Gemini to write the answer. Your name and email address are not. Both companies have their own privacy policies.</p>
          </Row>
          <Row title="Security"><p>Passwords are stored only as hashes, never as text, and the site uses HTTPS.</p></Row>
          <Row title="Your choices"><p>You can ask to see, correct or delete your data at any time. Write to <a href={`mailto:${contactEmail}`} className="link text-ink">{contactEmail}</a>.</p></Row>
        </div>
      </main>
    </MarketingShell>
  );
}
