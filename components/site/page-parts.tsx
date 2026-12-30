import type { ReactNode } from "react";

/** Large title at the top of a public page. */
export function PublicHead({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <header className="site-width pb-14 pt-20 sm:pb-20 sm:pt-28">
      <h1 className="max-w-[16ch] text-[clamp(2.7rem,7vw,6.2rem)] font-semibold leading-[0.95] tracking-[-0.055em]">{title}</h1>
      {children && <p className="mt-7 max-w-[36rem] text-[1.2rem] leading-relaxed text-soft">{children}</p>}
    </header>
  );
}

/** Heading on the left and its text on the right, set off by a line. */
export function Row({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-24 gap-x-16 gap-y-5 border-t border-ink/80 pb-14 pt-5 lg:grid-cols-[1fr_1.9fr]">
      <h2 className="text-[1.6rem] font-semibold leading-tight tracking-[-0.035em]">{title}</h2>
      <div className="max-w-[44rem] space-y-4 text-[17px] leading-[1.7] text-soft [&_strong]:font-medium [&_strong]:text-ink">{children}</div>
    </section>
  );
}
