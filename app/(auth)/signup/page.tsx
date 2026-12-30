"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { AuthShell, Divider, Field, FormError, PasswordField, SocialButtons } from "@/components/auth/auth-shell";
import { cn } from "@/lib/utils";

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}
const labels = ["Too short", "Weak", "Okay", "Good", "Strong"];

export default function SignupPage() {
  const { signup } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const score = useMemo(() => strength(password), [password]);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const cleanEmail = email.trim().toLowerCase();

    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (!cleanEmail.endsWith("@gmail.com"))
      return setError("Please use a @gmail.com address, or continue with Google above.");

    setLoading(true);
    try {
      await signup(cleanEmail, password, name.trim());
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not create your account. Please try again.";
      setError(
        message === "User already exists" ? "An account with this email already exists. Try signing in." : message
      );
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Open a practice account"
      subtitle="It is free, and takes under a minute."
      footer={<>Already have one? <Link href="/login" className="link text-ink">Log in</Link></>}
    >
      <SocialButtons />
      <Divider />
      <form onSubmit={handleSignup} className="space-y-5">
        <Field id="name" label="Your name" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" autoFocus />
        <Field id="email" label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" hint="Email sign-up takes Gmail addresses only." />
        <div>
          <PasswordField id="password" label="Password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" />
          <div className="mt-2 flex items-center gap-3" aria-live="polite">
            <div className="grid flex-1 grid-cols-4 gap-1">
              {[0, 1, 2, 3].map((k) => <span key={k} className={cn("h-[3px]", k < score ? "bg-brand" : "bg-line")} />)}
            </div>
            <span className="text-sm text-soft">{password ? labels[score] : "8 characters or more"}</span>
          </div>
        </div>
        <FormError>{error}</FormError>
        <button type="submit" disabled={loading} className="btn-primary h-12 w-full">{loading ? "Opening your account…" : "Open account"}</button>
        <p className="text-sm leading-relaxed text-soft">
          By continuing you agree to the <Link href="/terms" className="link">terms</Link> and <Link href="/privacy" className="link">privacy policy</Link>.
        </p>
      </form>
    </AuthShell>
  );
}
