export type Block =
  | { kind: "heading"; level: 2 | 3; text: string }
  | { kind: "text"; text: string }
  | { kind: "math"; text: string }
  | { kind: "list"; ordered: boolean; items: Item[] };
export type Item = { text: string; blocks: Block[] };

const HEADING = /^(#{1,6})\s+(.+)$/;
const BULLET = /^(\s*)(?:[-•]|(\d+)\.)\s+(.+)$/;
const FORMULA = /^\s*\$\$(.+)\$\$\s*$/;

/** Reads the small part of Markdown that lessons use: headings, nested lists, paragraphs and formulas. */
export function parseLesson(source: string, title?: string): Block[] {
  const root: Block[] = [];
  let open: { indent: number; list: Extract<Block, { kind: "list" }> }[] = [];
  let paragraph: string[] = [];

  const flush = () => {
    if (paragraph.length) root.push({ kind: "text", text: paragraph.join(" ") });
    paragraph = [];
  };

  for (const line of source.split("\n")) {
    if (!line.trim()) { flush(); continue; }

    const heading = HEADING.exec(line);
    if (heading) {
      flush();
      open = [];
      const text = heading[2].trim();
      // The page already shows the title.
      if (root.length || text !== title) root.push({ kind: "heading", level: heading[1].length > 2 ? 3 : 2, text });
      continue;
    }

    const formula = FORMULA.exec(line);
    if (formula) {
      flush();
      const inside = /^\s/.test(line) ? open.at(-1)?.list.items.at(-1)?.blocks : undefined;
      (inside ?? root).push({ kind: "math", text: formula[1] });
      continue;
    }

    const bullet = BULLET.exec(line);
    if (bullet) {
      flush();
      const indent = bullet[1].length;
      const ordered = bullet[2] !== undefined;
      open = open.filter((entry) => entry.indent <= indent);
      let current = open.at(-1);
      if (!current || current.indent < indent || current.list.ordered !== ordered) {
        const list = { kind: "list" as const, ordered, items: [] };
        const parent = current && current.indent < indent ? current.list.items.at(-1)?.blocks : undefined;
        (parent ?? root).push(list);
        if (current?.indent === indent) open.pop();
        current = { indent, list };
        open.push(current);
      }
      current.list.items.push({ text: bullet[3], blocks: [] });
      continue;
    }

    open = [];
    // A label such as "*Example:*" starts a paragraph of its own.
    if (/^\s*\*[^*]+:\*/.test(line)) flush();
    paragraph.push(line.trim());
  }
  flush();
  return root;
}

/** Whole minutes to read a lesson at 200 words a minute. */
export const readingMinutes = (source: string) => Math.max(1, Math.round(source.trim().split(/\s+/).length / 200));

/** The first paragraph as plain text. */
export function lessonSummary(source: string) {
  const first = parseLesson(source).find((block) => block.kind === "text");
  return first ? first.text.replace(/\*+/g, "") : "";
}
