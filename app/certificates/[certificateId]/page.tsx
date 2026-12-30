import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { LogoMark } from "@/components/brand/logo";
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
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 p-6">
      <article className="w-full max-w-3xl rounded-3xl border border-border bg-card p-8 text-center sm:p-14">
        <div className="mx-auto mb-8 w-fit">
          <LogoMark size={56} />
        </div>
        <p className="eyebrow">Certificate of completion</p>
        <p className="mt-8 text-muted-foreground">This certifies that</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">
          {certificate.user.name || "A LearnVestX learner"}
        </h1>
        <p className="mt-6 text-muted-foreground">passed</p>
        <p className="mt-2 text-2xl font-medium">{certificate.name}</p>
        <p className="mt-8 text-sm text-muted-foreground">
          {certificate.dateIssued.toLocaleDateString("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" })}
        </p>
        <p className="mt-2 break-all font-mono text-xs text-muted-foreground">{certificate.certificateId}</p>
        <p className="mt-8 text-xs text-muted-foreground">
          LearnVestX is an educational simulator. This is not a professional qualification.
        </p>
      </article>
      <PrintButton />
    </main>
  );
}
