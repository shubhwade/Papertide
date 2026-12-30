"use client";

import { useState, type FormEvent } from "react";
import { contactEmail } from "@/lib/site";

export function MessageForm() {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  // The site has no mail server, so this hands the message to the visitor's own email app.
  const open = (event: FormEvent) => {
    event.preventDefault();
    window.location.href = `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  };

  return (
    <form onSubmit={open} className="max-w-[44rem] space-y-5 border-t border-ink/80 pt-5">
      <label className="block"><span className="label">Subject</span><input required value={subject} onChange={(e) => setSubject(e.target.value)} className="field" /></label>
      <label className="block"><span className="label">Message</span><textarea required rows={7} value={message} onChange={(e) => setMessage(e.target.value)} className="field h-auto resize-y py-3 leading-relaxed" /></label>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="submit" className="btn-primary">Open in my email app</button>
        <p className="text-[15px] text-soft">Nothing is sent until you press send there.</p>
      </div>
    </form>
  );
}
