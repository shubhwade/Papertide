"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { searchItems } from "./nav-config";

/** Jump to any page or stock. Opens with Ctrl K, or ⌘K on a Mac. */
export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  useEffect(() => {
    const element = dialog.current;
    if (open && !element?.open) element?.showModal();
    if (!open && element?.open) element.close();
  }, [open]);

  const results = useMemo(() => {
    const words = query.trim().toLowerCase();
    const found = searchItems.filter((item) => `${item.label} ${item.hint}`.toLowerCase().includes(words));
    return found.sort((a, b) => Number(b.label.toLowerCase().startsWith(words)) - Number(a.label.toLowerCase().startsWith(words)));
  }, [query]);

  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Search pages and stocks"
      onClose={() => {
        setQuery("");
        setIndex(0);
        onOpenChange(false);
      }}
      onClick={(event) => event.target === event.currentTarget && onOpenChange(false)}
      className="m-0 mx-auto mt-[12vh] w-[min(560px,calc(100vw-32px))] rounded-md border border-ink/20 bg-ground p-0 text-ink shadow-[0_32px_80px_-24px_rgb(var(--ink)/0.5)] backdrop:bg-deep/60"
    >
      <input
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setIndex(0);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") setIndex((i) => Math.min(results.length - 1, i + 1));
          else if (event.key === "ArrowUp") setIndex((i) => Math.max(0, i - 1));
          else if (event.key === "Enter" && results[index]) go(results[index].href);
          else return;
          event.preventDefault();
        }}
        placeholder="Find a page or a stock"
        aria-label="Find a page or a stock"
        className="h-14 w-full border-b border-line bg-transparent px-5 text-[17px] outline-none placeholder:text-soft"
      />
      <ul className="max-h-[52vh] overflow-y-auto py-2">
        {results.length === 0 && <li className="px-5 py-6 text-soft">Nothing matches “{query}”.</li>}
        {results.map((item, i) => (
          <li key={item.href}>
            <button
              onMouseEnter={() => setIndex(i)}
              onClick={() => go(item.href)}
              className={cn("flex w-full items-baseline justify-between gap-6 px-5 py-2.5 text-left", i === index && "bg-inset")}
            >
              <span className="font-medium">{item.label}</span>
              <span className="truncate text-sm text-soft">{item.hint}</span>
            </button>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
