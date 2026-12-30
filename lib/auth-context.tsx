"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { SessionProvider, signOut as nextAuthSignOut, useSession } from "next-auth/react";
import posthog from "posthog-js";
import { accessToken, api, ApiError, type User } from "./api";
import { hardNavigate } from "./navigation";

type AuthContextType = {
  user: User | null;
  /** True until we know whether someone is signed in. */
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Loads the user for the stored token. Forgets the token if the server rejects it. */
async function loadUser(): Promise<User | null> {
  if (!accessToken.get()) return null;
  try {
    return await api.auth.me();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) accessToken.clear();
    return null;
  }
}

function AuthState({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const leaving = useRef(false);
  const socialToken = (session as { accessToken?: string } | null)?.accessToken;

  useEffect(() => {
    let current = true;
    async function restore() {
      let found = await loadUser();
      // Google and GitHub sign-in keep the token in the NextAuth session.
      if (!found && status === "loading") return;
      if (!found && socialToken && !leaving.current) {
        accessToken.set(socialToken);
        found = await loadUser();
      }
      if (!current) return;
      if (found && posthog.__loaded) posthog.identify(String(found.id));
      setUser(found);
      setLoading(false);
    }
    void restore();
    return () => {
      current = false;
    };
  }, [status, socialToken]);

  const login = useCallback(async (email: string, password: string) => {
    accessToken.set((await api.auth.login(email, password)).accessToken);
    hardNavigate("/dashboard");
  }, []);

  const signup = useCallback(async (email: string, password: string, name: string) => {
    accessToken.set((await api.auth.signup(email, password, name)).accessToken);
    hardNavigate("/dashboard");
  }, []);

  const logout = useCallback(async () => {
    leaving.current = true;
    accessToken.clear();
    if (posthog.__loaded) posthog.reset();
    await Promise.allSettled([api.auth.logout(), nextAuthSignOut({ redirect: false })]);
    hardNavigate("/login");
  }, []);

  const refreshUser = useCallback(async () => {
    const latest = await loadUser();
    if (latest) setUser(latest);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <AuthState>{children}</AuthState>
    </SessionProvider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
