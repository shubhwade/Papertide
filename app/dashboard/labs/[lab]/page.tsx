import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";
import { PageHead } from "@/components/app/parts";
import { BondLab } from "@/components/labs/bonds";
import { LABS } from "@/components/labs/catalog";
import { CompanyValueLab } from "@/components/labs/company-value";
import { FuturesLab } from "@/components/labs/futures";
import { IndicatorsLab } from "@/components/labs/indicators";
import { OptionsLab } from "@/components/labs/options";
import { PositionSizeLab } from "@/components/labs/position-size";
import { TaxLab } from "@/components/labs/tax";
import { TwoStocksLab } from "@/components/labs/two-stocks";

const VIEWS: Record<string, ComponentType> = {
  "company-value": CompanyValueLab,
  bonds: BondLab,
  "two-stocks": TwoStocksLab,
  indicators: IndicatorsLab,
  options: OptionsLab,
  futures: FuturesLab,
  "position-size": PositionSizeLab,
  tax: TaxLab,
};

type Props = { params: Promise<{ lab: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lab } = await params;
  return { title: LABS.find((item) => item.slug === lab)?.title ?? "Lab" };
}

export default async function LabPage({ params }: Props) {
  const { lab: slug } = await params;
  const at = LABS.findIndex((item) => item.slug === slug);
  const View = VIEWS[slug];
  if (at < 0 || !View) notFound();
  const next = LABS[(at + 1) % LABS.length];
  return (
    <>
      <div>
        <Link href="/dashboard/labs" className="mb-3 inline-block text-[15px] text-soft underline-offset-4 hover:underline">Labs</Link>
        <PageHead title={LABS[at].title}>{LABS[at].question}</PageHead>
      </div>
      <View />
      <nav aria-label="Next lab" className="border-t border-ink/80 pt-5">
        <Link href={`/dashboard/labs/${next.slug}`} className="group flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1"><span className="text-[1.4rem] font-semibold tracking-[-0.035em] underline-offset-4 group-hover:underline">Next: {next.title}</span><span className="text-soft">{next.question}</span></Link>
      </nav>
    </>
  );
}
