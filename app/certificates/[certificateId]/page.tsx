import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Logo } from "@/components/brand/logo";
import { PrintButton } from "@/components/certificates/print-button";
import { prisma } from "@/lib/prisma";

type Props = { params: Promise<{ certificateId: string }> };

// Anyone with the link can open a certificate, so select only what it shows.
const getCertificate = cache((certificateId: string) =>
  prisma.certificate.findUnique({
    where: { certificateId },
    select: { certificateId: true, name: true, dateIssued: true, user: { select: { name: true } } },
  })
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const certificate = await getCertificate((await params).certificateId);
  return { title: certificate ? `Certificate: ${certificate.name}` : "Certificate", robots: { index: false } };
}

export default async function CertificatePage({ params }: Props) {
  const certificate = await getCertificate((await params).certificateId);
  if (!certificate) notFound();

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center gap-8 p-5 sm:p-10">
      <article className="relative isolate overflow-hidden border border-ink/80 bg-ground">
        <div className="on-deep bg-hero px-7 py-8 text-on-hero [print-color-adjust:exact] sm:px-14 sm:py-10">
          <Logo size={36} />
        </div>
        <div className="px-7 pb-10 pt-12 sm:px-14 sm:pb-14 sm:pt-20">
          <h1 className="text-[clamp(2.4rem,7vw,5rem)] font-semibold leading-[0.98] tracking-[-0.055em]">{certificate.user.name || "A Papertide learner"}</h1>
          <p className="mt-6 max-w-xl text-[1.25rem] leading-relaxed text-soft">
            passed the quiz <span className="font-medium text-ink">{certificate.name.replace(/ Quiz$/, "")}</span>
          </p>
          <dl className="mt-16 grid gap-6 border-t border-ink/80 pt-5 text-[15px] sm:grid-cols-[1fr_2fr]">
            <div><dt className="text-soft">Date</dt><dd className="mt-1 font-medium">{certificate.dateIssued.toLocaleDateString("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" })}</dd></div>
            <div><dt className="text-soft">Certificate number</dt><dd className="mt-1 break-all font-medium tabular-nums">{certificate.certificateId}</dd></div>
          </dl>
          <p className="mt-8 text-sm leading-relaxed text-soft">Papertide is a teaching simulator. This shows that a quiz was passed and is not a professional qualification.</p>
        </div>
      </article>
      <div><PrintButton /></div>
    </main>
  );
}
