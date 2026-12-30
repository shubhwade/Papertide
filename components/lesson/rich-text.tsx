import { Fragment, type ReactNode } from "react";
import { parseLesson, type Block } from "@/lib/lesson";
import { cn } from "@/lib/utils";

const SYMBOLS: Record<string, string> = { times: "×", approx: "≈", div: "÷", left: "", right: "", cdot: "·", le: "≤", ge: "≥" };

/** Reads `{…}` starting at `at`, and returns what is inside and where it ends. */
function group(source: string, at: number): [string, number] {
  let depth = 0;
  for (let i = at; i < source.length; i++) {
    if (source[i] === "{") depth++;
    if (source[i] === "}" && --depth === 0) return [source.slice(at + 1, i), i + 1];
  }
  return [source.slice(at + 1), source.length];
}

/** Draws the few LaTeX commands that lessons use, without a maths library. */
function math(source: string): ReactNode[] {
  const out: ReactNode[] = [];
  let plain = "";
  const push = (node: ReactNode) => { if (plain) out.push(plain); plain = ""; out.push(node); };

  for (let i = 0; i < source.length;) {
    if (source[i] !== "\\") {
      // A minus sign reads better than a hyphen. "6-month" never appears outside \text.
      plain += source[i] === "-" ? "−" : source[i];
      i++;
      continue;
    }
    const name = /^[a-zA-Z]+/.exec(source.slice(i + 1))?.[0] ?? "";
    i += 1 + Math.max(name.length, 1);
    if (name === "text") {
      const [inner, end] = group(source, i);
      push(<Fragment key={out.length}>{inner}</Fragment>);
      i = end;
    } else if (name === "frac") {
      const [top, middle] = group(source, i);
      const [bottom, end] = group(source, middle);
      push(
        <span key={out.length} className="mx-1 inline-flex flex-col items-center align-middle leading-tight">
          <span className="border-b border-current px-1.5 pb-1">{math(top)}</span>
          <span className="sr-only"> divided by </span>
          <span className="px-1.5 pt-1">{math(bottom)}</span>
        </span>
      );
      i = end;
    } else plain += name ? SYMBOLS[name] ?? name : source[i - 1];
  }
  if (plain) out.push(plain);
  return out;
}

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*.+?\*\*|\*[^*\s][^*]*\*|\$[^$]+\$)/).map((part, i) => {
    if (/^\*\*.+\*\*$/.test(part)) return <strong key={i} className="font-semibold text-ink">{inline(part.slice(2, -2))}</strong>;
    if (/^\*[^*]+\*$/.test(part)) return <em key={i} className="font-medium not-italic text-ink">{part.slice(1, -1)}</em>;
    if (/^\$[^$]+\$$/.test(part)) return <span key={i} className="tabular-nums text-ink">{math(part.slice(1, -1))}</span>;
    return part;
  });
}

function Blocks({ blocks, nested = false }: { blocks: Block[]; nested?: boolean }) {
  return blocks.map((block, i) => {
    if (block.kind === "heading") {
      return block.level === 2
        ? <h2 key={i} className="!mt-12 border-t border-line pt-6 text-[1.5rem] font-semibold leading-tight tracking-[-0.03em] text-ink">{inline(block.text)}</h2>
        : <h3 key={i} className="!mt-8 text-[1.15rem] font-semibold tracking-[-0.02em] text-ink">{inline(block.text)}</h3>;
    }
    if (block.kind === "math") return <div key={i} className="overflow-x-auto border-l-2 border-accent py-2 pl-5 text-[18px] text-ink">{math(block.text)}</div>;
    if (block.kind === "text") return <p key={i}>{inline(block.text)}</p>;
    const List = block.ordered ? "ol" : "ul";
    return (
      <List key={i} className={cn("space-y-3 pl-5 marker:text-brand", block.ordered ? "list-decimal marker:font-medium" : "list-disc", nested && "mt-3")}>
        {block.items.map((item, k) => (
          <li key={k} className="pl-1.5">
            {inline(item.text)}
            {item.blocks.length > 0 && <div className="space-y-3 pt-1"><Blocks blocks={item.blocks} nested /></div>}
          </li>
        ))}
      </List>
    );
  });
}

export function RichText({ source, title, className }: { source: string; title?: string; className?: string }) {
  return <div className={cn("space-y-5 text-[17px] leading-[1.75] text-soft", className)}><Blocks blocks={parseLesson(source, title)} /></div>;
}
