"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { AuthShell, Divider, Field, FormError, PasswordField, SocialButtons } from "@/components/auth/auth-shell";

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign you in. Please try again.");
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Your portfolio kept moving while you were away."
      footer={<>New here? <Link href="/signup" className="link text-ink">Open a free account</Link></>}
    >
      <SocialButtons />
      <Divider />
      <form onSubmit={handleLogin} className="space-y-5">
        <Field id="email" label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" autoFocus />
        <PasswordField id="password" label="Password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        <FormError>{error}</FormError>
        <button type="submit" disabled={loading} className="btn-primary h-12 w-full">{loading ? "Signing in…" : "Log in"}</button>
      </form>
    </AuthShell>
  );
}
