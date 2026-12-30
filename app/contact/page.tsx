"use client";

import { useState, type FormEvent } from "react";
import { Bug, Mail } from "lucide-react";
import { MarketingShell } from "@/components/site/marketing-shell";

const EMAIL = "learnvestx@gmail.com";
const ISSUES = "https://github.com/shubhwade/learnvestx/issues";

const card = "rounded-xl border border-foreground/10 bg-foreground/5 p-6";
const field =
  "w-full rounded-lg border border-foreground/10 bg-foreground/5 p-3 focus:border-foreground/30 focus:outline-none";

export default function ContactPage() {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  // The site has no mail server, so this hands the message to the visitor's own email app.
  const openEmail = (event: FormEvent) => {
    event.preventDefault();
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  };

  return (
    <MarketingShell>
      <main className="mx-auto max-w-4xl px-6 py-16">
        <h1 className="mb-4 text-4xl font-bold">Contact us</h1>
        <p className="mb-12 text-foreground/60">Questions, ideas and problem reports are all welcome.</p>

        <div className="grid gap-12 md:grid-cols-2">
          <div className="space-y-6">
            <div className={card}>
              <Mail className="mb-3 h-6 w-6 text-foreground/60" />
              <h2 className="mb-1 font-semibold">Email</h2>
              <a href={`mailto:${EMAIL}`} className="text-sm text-foreground/60 underline underline-offset-4">
                {EMAIL}
              </a>
            </div>
            <div className={card}>
              <Bug className="mb-3 h-6 w-6 text-foreground/60" />
              <h2 className="mb-1 font-semibold">Found a bug?</h2>
              <a href={ISSUES} className="text-sm text-foreground/60 underline underline-offset-4">
                Open an issue on GitHub
              </a>
            </div>
          </div>

          <form onSubmit={openEmail} className={`${card} space-y-4`}>
            <div>
              <label htmlFor="subject" className="mb-1 block text-sm text-foreground/60">Subject</label>
              <input id="subject" required value={subject} onChange={(e) => setSubject(e.target.value)} className={field} />
            </div>
            <div>
              <label htmlFor="message" className="mb-1 block text-sm text-foreground/60">Message</label>
              <textarea id="message" required rows={6} value={message} onChange={(e) => setMessage(e.target.value)} className={`${field} resize-none`} />
            </div>
            <button type="submit" className="btn-primary w-full">Open in your email app</button>
            <p className="text-xs text-foreground/50">Nothing is sent until you press send in your email app.</p>
          </form>
        </div>
      </main>
    </MarketingShell>
  );
}
