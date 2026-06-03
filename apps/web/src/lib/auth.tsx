// Auth/session context. Token kept in memory; mock client holds the session server-side.
// When the real backend lands, the refresh-cookie flow plugs in here without touching consumers.

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { AuthSession, ChangePasswordInput, LoginInput, UserRole } from "@acp/shared";
import { api } from "@/lib/api";
import { queryClient } from "@/app/queryClient";

interface AuthContextValue {
  session: AuthSession | null;
  role: UserRole | null;
  isAdmin: boolean;
  mustChangePassword: boolean;
  login: (input: LoginInput) => Promise<void>;
  logout: () => Promise<void>;
  changePassword: (input: ChangePasswordInput) => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const STORAGE_KEY = "acp.session";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore a previous session on reload: rehydrate the API client from the stored token,
  // then the React session. Real auth will validate the token server-side.
  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const restored = JSON.parse(raw) as AuthSession;
        api.setAuthToken(restored.accessToken);
        setSession(restored);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setLoading(false);
  }, []);

  const login = async (input: LoginInput) => {
    const s = await api.login(input);
    queryClient.clear(); // drop any prior user's cached data
    setSession(s);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  };

  const logout = async () => {
    await api.logout();
    api.setAuthToken(null);
    queryClient.clear(); // no cross-user data leakage
    setSession(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  const changePassword = async (input: ChangePasswordInput) => {
    await api.changePassword(input);
    if (session) {
      const next: AuthSession = {
        ...session,
        user: { ...session.user, mustChangePassword: false },
      };
      setSession(next);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        role: session?.user.role ?? null,
        isAdmin: session?.user.role === "ADMIN",
        mustChangePassword: session?.user.mustChangePassword ?? false,
        login,
        logout,
        changePassword,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
