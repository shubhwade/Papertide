import type { Metadata } from "next";
import { MarketingShell } from "@/components/site/marketing-shell";
import { PublicHead } from "@/components/site/page-parts";
import { contactEmail, repoUrl } from "@/lib/site";
import { MessageForm } from "./message-form";

export const metadata: Metadata = { title: "Contact", description: "Questions, ideas and problem reports." };

export default function ContactPage() {
  return (
    <MarketingShell>
      <main>
        <PublicHead title="Write to us">Questions, ideas and problems are all welcome.</PublicHead>
        <div className="site-width grid gap-x-16 gap-y-14 pb-28 lg:grid-cols-[1fr_1.9fr]">
          <dl className="space-y-7 border-t border-ink/80 pt-5">
            <div><dt className="text-soft">Email</dt><dd className="mt-1 break-words text-[1.2rem] font-medium tracking-[-0.02em]"><a href={`mailto:${contactEmail}`} className="link">{contactEmail}</a></dd></div>
            <div><dt className="text-soft">Something is broken</dt><dd className="mt-1 text-[1.2rem] font-medium tracking-[-0.02em]"><a href={`${repoUrl}/issues`} className="link">Report it on GitHub</a></dd></div>
          </dl>
          <MessageForm />
        </div>
      </main>
    </MarketingShell>
  );
}
