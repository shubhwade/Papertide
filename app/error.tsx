"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <main className="site-width flex min-h-[70vh] flex-col items-start justify-center py-16">
      <h1 className="text-[clamp(2.4rem,6vw,4.8rem)] font-semibold leading-[0.98] tracking-[-0.05em]">Something broke.</h1>
      <p className="mt-5 max-w-md text-[17px] leading-relaxed text-soft">It was our side, not yours. Your account and progress are safe.</p>
      <div className="mt-8 flex flex-wrap gap-3"><button onClick={reset} className="btn-primary">Try again</button><Link href="/" className="btn-line">Go to the start</Link></div>
    </main>
  );
}
