"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { Loading, PageHead, Problem } from "@/components/app/parts";
import { useAccount } from "@/hooks/use-account";
import { answer } from "@/lib/answers";
import { api, ApiError } from "@/lib/api";
import { insightsFor } from "@/lib/insights";

type Message = { id: string; role: "user" | "assistant"; content: string; note?: string };

const STARTERS = ["How risky is my portfolio?", "What would a crash cost me?", "Am I spread out enough?", "What is a P/E ratio?"];

function Text({ children }: { children: string }) {
  return children.split("\n").filter(Boolean).map((line, i) => (
    <p key={i} className="mt-2 first:mt-0">{line.split("**").map((part, k) => (k % 2 ? <strong key={k} className="font-semibold">{part}</strong> : part))}</p>
  ));
}

export default function CopilotPage() {
  const { account, risk, error, reload } = useAccount();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [messages, thinking]);

  if (error && !account) return <Problem message={error} retry={reload} />;
  if (!account) return <Loading />;

  const ask = async (text: string) => {
    const question = text.trim();
    if (!question || thinking) return;
    const history: Message[] = [...messages, { id: crypto.randomUUID(), role: "user", content: question }];
    setMessages(history);
    setInput("");
    setThinking(true);
    let reply: Pick<Message, "content" | "note">;
    try {
      const recent = history.slice(-9).map(({ role, content }) => ({ role, content: content.slice(0, 2000) }));
      reply = { content: (await api.chat(recent)).reply };
    } catch (cause) {
      reply = cause instanceof ApiError && cause.status === 503
        ? { content: answer(question, account, risk), note: "Worked out from your account. The AI service is not available right now." }
        : { content: cause instanceof Error ? cause.message : "That didn't work. Please try again." };
    }
    setMessages([...history, { id: crypto.randomUUID(), role: "assistant", ...reply }]);
    setThinking(false);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void ask(input);
  };

  return (
    <>
      <PageHead title="Copilot">Ask about an idea, or about your own practice account. It can see your holdings and their risk.</PageHead>

      <div className="grid gap-x-16 gap-y-14 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-label="Conversation" className="flex min-h-[26rem] flex-col border-t border-ink/80">
          <div className="flex-1 space-y-9 py-8" aria-live="polite">
            {messages.length === 0 && (
              <ul>
                {STARTERS.map((question) => (
                  <li key={question}>
                    <button onClick={() => ask(question)} className="w-full border-b border-line py-4 text-left text-[1.3rem] font-medium tracking-[-0.025em] transition-colors hover:text-brand sm:text-[1.5rem]">{question}</button>
                  </li>
                ))}
              </ul>
            )}
            {messages.map((message) => message.role === "user" ? (
              <p key={message.id} className="max-w-2xl text-[1.3rem] font-semibold leading-snug tracking-[-0.025em]">{message.content}</p>
            ) : (
              <div key={message.id} className="max-w-2xl border-l-2 border-brand pl-6 text-[17px] leading-relaxed">
                <Text>{message.content}</Text>
                {message.note && <p className="mt-3 text-sm text-soft">{message.note}</p>}
              </div>
            ))}
            {thinking && <p role="status" className="border-l-2 border-line pl-6 text-soft">Working it out</p>}
            <div ref={end} />
          </div>
          <form onSubmit={submit} className="sticky bottom-0 flex gap-3 bg-ground py-4">
            <input aria-label="Your question" maxLength={2000} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask a question" className="field h-12" />
            <button type="submit" aria-label="Send" disabled={thinking || !input.trim()} className="btn-primary h-12 w-12 shrink-0 px-0"><ArrowUp className="h-5 w-5" /></button>
          </form>
          <p className="text-sm text-soft">Answers can be wrong. Use them to learn, not to decide about real money.</p>
        </section>

        {risk && (
          <aside className="xl:sticky xl:top-28 xl:self-start">
            <h2 className="border-t border-ink/80 pt-4 text-[1.2rem] font-semibold tracking-[-0.02em]">Worth asking about</h2>
            <ul className="mt-3">
              {insightsFor(risk, account.holdings).map((item) => (
                <li key={item.title} className="border-b border-line py-4 last:border-b-0">
                  <p className="font-medium leading-snug">{item.title}</p>
                  <Link href={item.href} className="link mt-2 inline-block text-[15px] text-brand">{item.action}</Link>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </>
  );
}
