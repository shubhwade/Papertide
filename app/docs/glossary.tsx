"use client";

import { useMemo, useState } from "react";
import { GLOSSARY } from "@/lib/glossary";

export function Glossary() {
  const [query, setQuery] = useState("");
  const found = useMemo(() => {
    const text = query.trim().toLowerCase();
    return text ? GLOSSARY.filter((t) => [t.word, t.meaning, ...(t.also ?? [])].join(" ").toLowerCase().includes(text)) : GLOSSARY;
  }, [query]);

  return (
    <>
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a word" aria-label="Find a word" className="field" />
      <dl aria-live="polite">
        {found.map((term) => (
          <div key={term.word} className="gap-8 border-b border-line py-4 sm:grid sm:grid-cols-[11rem_1fr]">
            <dt className="font-medium leading-snug text-ink">{term.word}</dt>
            <dd className="mt-1 leading-relaxed sm:mt-0">{term.meaning}</dd>
          </div>
        ))}
      </dl>
      {found.length === 0 && <p>No word matches “{query}”. Try the Copilot in your account.</p>}
    </>
  );
}
