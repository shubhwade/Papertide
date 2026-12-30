import type { Metadata } from "next";
import { MarketingShell } from "@/components/site/marketing-shell";
import { PublicHead, Row } from "@/components/site/page-parts";

export const metadata: Metadata = { title: "Terms", description: "The terms for using Papertide." };

export default function TermsPage() {
  return (
    <MarketingShell>
      <main>
        <PublicHead title="Terms">By using Papertide you agree to these. Last updated in December 2026.</PublicHead>
        <div className="site-width pb-20">
          <Row title="It is for learning"><p>Papertide is an educational simulator. All money in it is virtual, all prices are simulated, and no real trades take place.</p></Row>
          <Row title="It is not advice"><p>Nothing here is a recommendation to buy or sell anything. Results in a simulator say nothing certain about results in a real market. Speak to a registered adviser before you make real investment decisions.</p></Row>
          <Row title="Your account"><p>Give correct details when you sign up, and keep your password to yourself. You are responsible for what happens in your account.</p></Row>
          <Row title="Fair use"><p>Don&apos;t abuse the service, try to break into it or manipulate it, or use automated scripts on it.</p></Row>
          <Row title="Changes"><p>These terms can change at any time. If you carry on using Papertide after a change, you accept the new terms.</p></Row>
        </div>
      </main>
    </MarketingShell>
  );
}
