import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LABS, practiceFor } from "@/components/labs/catalog";
import { RichText } from "@/components/lesson/rich-text";
import { answer } from "@/lib/answers";
import { portfolioRisk } from "@/lib/analytics";
import { findTerm, GLOSSARY } from "@/lib/glossary";
import { lessonSummary, parseLesson, readingMinutes } from "@/lib/lesson";
import { valuePortfolio } from "@/lib/portfolio";
import { shuffled } from "@/lib/shuffle";
import { ALL_LESSONS } from "@/prisma/lessons-data";

test("lessons read headings, nested lists and formulas", () => {
  const blocks = parseLesson("# Title\n\nFirst\nline.\n\n1. One\n   - Inside\n2. Two\n\n$$\\text{A}$$", "Title");
  assert.deepEqual(blocks.map((block) => block.kind), ["text", "list", "math"]);
  assert.deepEqual(blocks[0], { kind: "text", text: "First line." });
  const list = blocks[1];
  assert.ok(list.kind === "list" && list.ordered && list.items.length === 2);
  assert.equal(list.items[0].blocks[0].kind, "list");
});

test("no lesson shows raw markup, and each has a summary and somewhere to practise", () => {
  for (const lesson of ALL_LESSONS) {
    const text = renderToStaticMarkup(createElement(RichText, { source: lesson.content, title: lesson.title })).replace(/<[^>]+>/g, " ");
    assert.doesNotMatch(text, /\*\*|\$|\\|^#|\s#+\s/, lesson.title);
    assert.ok(lessonSummary(lesson.content).length > 20 && readingMinutes(lesson.content) >= 1, lesson.title);
    assert.ok(practiceFor(lesson.title).href, lesson.title);
  }
});

test("every lab belongs to lessons that exist", () => {
  const titles = new Set(ALL_LESSONS.map((lesson) => lesson.title));
  for (const lab of LABS) for (const lesson of lab.lessons) assert.ok(titles.has(lesson), `${lab.title}: ${lesson}`);
});

test("lesson text can't add HTML to the page", () => {
  assert.doesNotMatch(renderToStaticMarkup(createElement(RichText, { source: "Hi <img src=x onerror=alert(1)>" })), /<img/);
});

test("shuffling keeps every option and repeats for the same seed", () => {
  const items = [1, 2, 3, 4];
  assert.deepEqual([...shuffled(items, 9)].sort(), items);
  assert.deepEqual(shuffled(items, 9), shuffled(items, 9));
  assert.ok(new Set(Array.from({ length: 40 }, (_, seed) => shuffled(items, seed)[0])).size === 4);
});

test("the glossary finds the word that was asked about", () => {
  assert.equal(new Set(GLOSSARY.map((term) => term.word)).size, GLOSSARY.length);
  assert.equal(findTerm("What is a P/E ratio?")?.word, "P/E ratio");
  assert.equal(findTerm("explain index funds")?.word, "Index fund");
  assert.equal(findTerm("hello there"), undefined);
});

test("built-in answers use the account's own figures", () => {
  const now = Date.now();
  const account = valuePortfolio(60_000, [{ stockSymbol: "TCS", quantity: 10, avgPrice: 3000 }], now);
  const risk = portfolioRisk(account.holdings.map((h) => ({ symbol: h.symbol, value: h.value })), 60_000, now);
  assert.match(answer("What would a crash cost me?", account, risk), /fell 20%/);
  assert.match(answer("How is my TCS doing?", account, risk), /10 TCS/);
  assert.match(answer("What is beta?", account, risk), /^\*\*Beta/);
  assert.match(answer("How risky is my portfolio?", account, risk), /a year/);
  assert.match(answer("Should I buy ITC?", account, risk), /can't tell you/);
  assert.match(answer("How is my portfolio?", valuePortfolio(100_000, [], now), null), /don't own any/);
});
