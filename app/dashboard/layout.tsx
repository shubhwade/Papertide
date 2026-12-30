"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LogoMark } from "@/components/brand/logo";
import { Shell } from "@/components/layout/shell";
import { Toaster } from "@/components/ui/toaster";
import { useAuth } from "@/lib/auth-context";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-deep text-on-deep" role="status">
        <LogoMark size={56} className="animate-pulse" />
        <span className="sr-only">Loading your account</span>
      </div>
    );
  }
  return (
    <>
      <Shell>{children}</Shell>
      <Toaster />
    </>
  );
}
