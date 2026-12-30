import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { WaveField } from "@/components/visual/wave-field";

export default function NotFound() {
  return (
    <main className="on-deep relative isolate flex min-h-screen flex-col overflow-hidden bg-hero text-on-hero">
      <div className="absolute inset-0 -z-10"><WaveField /></div>
      <div className="site-width flex flex-1 flex-col items-start justify-between gap-16 py-8 sm:py-12">
        <Link href="/" aria-label="Papertide home"><Logo /></Link>
        <div>
          <h1 className="text-[clamp(2.9rem,8vw,7.5rem)] font-semibold leading-[0.94] tracking-[-0.055em]">This page<br />has gone out.</h1>
          <p className="mt-6 max-w-md text-[1.15rem] leading-relaxed text-soft-hero">It has moved or never existed. Unlike the tide, it won&apos;t be back.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/" className="btn-hero">Go to the start</Link><Link href="/docs" className="btn-hero-line">Read the guide</Link></div>
        </div>
      </div>
    </main>
  );
}
