import Link from "next/link";
import { PageHead } from "@/components/app/parts";
import { LABS } from "@/components/labs/catalog";

export const metadata = { title: "Labs" };

export default function LabsPage() {
  return (
    <>
      <PageHead title="Labs">Working models of the ideas in the lessons. Move the numbers and see what gives.</PageHead>
      <ul className="border-t border-ink/80">
        {LABS.map((lab) => (
          <li key={lab.slug}>
            <Link href={`/dashboard/labs/${lab.slug}`} className="group grid items-baseline gap-x-10 gap-y-1 border-b border-line py-6 transition-colors hover:bg-inset md:grid-cols-[19rem_1fr_auto]">
              <span className="text-[1.5rem] font-semibold leading-tight tracking-[-0.035em]">{lab.title}</span>
              <span className="text-[17px] text-soft">{lab.question}</span>
              <span className="hidden text-[15px] text-brand underline-offset-4 group-hover:underline md:block">Open</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
