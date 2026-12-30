"use client";

import Link from "next/link";
import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { signIn } from "next-auth/react";
import { Logo } from "@/components/brand/logo";
import { WaveField } from "@/components/visual/wave-field";

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden fill="currentColor">
      <path d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.68 3.7 14.55 2.75 12 2.75 6.9 2.75 2.75 6.9 2.75 12S6.9 21.25 12 21.25c5.34 0 8.88-3.75 8.88-9.04 0-.6-.06-1.06-.13-1.51z" />
    </svg>
  );
}
function GithubIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

export function SocialButtons() {
  return (
    <div className="grid grid-cols-2 gap-3">
      <button type="button" onClick={() => signIn("google", { callbackUrl: "/dashboard" })} className="btn-line"><GoogleIcon /> Google</button>
      <button type="button" onClick={() => signIn("github", { callbackUrl: "/dashboard" })} className="btn-line"><GithubIcon /> GitHub</button>
    </div>
  );
}

export function Divider({ label = "or with email" }: { label?: string }) {
  return (
    <div className="my-6 flex items-center gap-4 text-sm text-soft">
      <span className="h-px flex-1 bg-line" />{label}<span className="h-px flex-1 bg-line" />
    </div>
  );
}

export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: ReactNode; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(480px,1fr)_1.25fr]">
      <main className="flex flex-col px-5 py-6 sm:px-10">
        <Link href="/" aria-label="Papertide home" className="self-start"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">
          <h1 className="text-[2.6rem] font-semibold leading-none tracking-[-0.045em]">{title}</h1>
          <p className="mb-8 mt-4 text-[17px] leading-relaxed text-soft">{subtitle}</p>
          {children}
          <p className="mt-7 text-[15px] text-soft">{footer}</p>
        </div>
      </main>
      <div className="relative isolate hidden overflow-hidden border-l border-line bg-hero text-on-hero lg:block">
        <div className="absolute inset-0 -z-10"><WaveField /></div>
        <p className="absolute bottom-14 left-14 right-14 text-[clamp(2rem,3.6vw,3.6rem)] font-semibold leading-[1] tracking-[-0.05em]">
          ₹1,00,000 to practise with.<br />None of it real.
        </p>
      </div>
    </div>
  );
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; hint?: ReactNode };

export function Field({ id, label, hint, ...props }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} aria-describedby={hint ? `${id}-hint` : undefined} className="field h-12" {...props} />
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-soft">{hint}</p>}
    </div>
  );
}

export function PasswordField(props: FieldProps) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Field {...props} type={show ? "text" : "password"} style={{ paddingRight: "4.5rem" }} />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-1 top-[27px] h-12 px-3 text-sm font-medium text-soft hover:text-ink">
        {show ? "Hide" : "Show"}
      </button>
    </div>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  return children ? <p role="alert" className="border-l-2 border-loss pl-3 text-[15px] leading-relaxed text-loss">{children}</p> : null;
}
