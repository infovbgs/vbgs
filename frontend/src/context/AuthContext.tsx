"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { apiFetch, ApiError } from "@/lib/api";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  provider?: string;
  createdAt?: string;
  isAdmin: boolean;
}

interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  loading: boolean;
  // A regular donor/volunteer session - deliberately excludes admin
  // accounts, so an admin browsing the public site still sees Login/Signup
  // rather than a donor-oriented account menu.
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithOtp: (email: string, code: string) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    phone?: string;
  }) => Promise<void>;
  logout: () => void;
  // Merges a patch (e.g. from PATCH /auth/me) into the stored user without
  // requiring the caller to re-login for the new values to take effect.
  updateUser: (patch: Partial<AuthUser>) => void;
}

const TOKEN_KEY = "user_token";
const REFRESH_TOKEN_KEY = "user_refresh_token";
const USER_KEY = "user_data";

// Access tokens are short-lived (15m server-side) so a stolen one has a
// small blast radius; this silently refreshes well inside that window so
// an open tab never hits a 401 from expiry during normal use.
const SILENT_REFRESH_INTERVAL_MS = 10 * 60 * 1000;

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const userStr = localStorage.getItem(USER_KEY);
      if (token && userStr) {
        // localStorage is only reachable client-side post-mount, so this
        // one-time hydration from browser storage can't be derived during
        // render - an effect is the only option here.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAccessToken(token);
        setUser(JSON.parse(userStr));
      }
    } catch {
      // Corrupt/blocked storage - fall back to a logged-out state.
    } finally {
      setLoading(false);
    }
  }, []);

  const persist = useCallback((data: AuthResponse) => {
    localStorage.setItem(TOKEN_KEY, data.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setAccessToken(data.accessToken);
    setUser(data.user);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setAccessToken(null);
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (!storedRefreshToken) return;
    try {
      const data = await apiFetch<AuthResponse>("/auth/refresh", {
        method: "POST",
        body: JSON.stringify({ refreshToken: storedRefreshToken }),
      });
      persist(data);
    } catch {
      // Refresh token invalid/expired/revoked (e.g. logged out elsewhere,
      // or it's been 30+ days) - fall back to a logged-out state rather
      // than looping on a request that will keep failing.
      clearSession();
    }
  }, [persist, clearSession]);

  // Kicks off once a session exists (login/register/hydration) and again
  // whenever the logged-in user changes - not on every token rotation,
  // since persist() doesn't change user.id and would otherwise retrigger
  // this and cause a refresh loop.
  useEffect(() => {
    if (loading || !user || user.isAdmin) return;
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        refresh();
      }
    };
    init();
    const interval = setInterval(refresh, SILENT_REFRESH_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, user?.id]);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await apiFetch<AuthResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (data.user.isAdmin) {
        throw new ApiError("Admins must log in through the admin portal.", 403);
      }
      persist(data);
    },
    [persist],
  );

  const loginWithOtp = useCallback(
    async (email: string, code: string) => {
      const data = await apiFetch<AuthResponse>("/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ email, code }),
      });
      if (data.user.isAdmin) {
        throw new ApiError("Admins must log in through the admin portal.", 403);
      }
      persist(data);
    },
    [persist],
  );

  const loginWithGoogle = useCallback(
    async (idToken: string) => {
      const data = await apiFetch<AuthResponse>("/auth/google", {
        method: "POST",
        body: JSON.stringify({ token: idToken }),
      });
      if (data.user.isAdmin) {
        throw new ApiError("Admins must log in through the admin portal.", 403);
      }
      persist(data);
    },
    [persist],
  );

  const register = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      phone?: string;
    }) => {
      const data = await apiFetch<AuthResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify(input),
      });
      persist(data);
    },
    [persist],
  );

  const logout = useCallback(() => {
    const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    clearSession();
    if (storedRefreshToken) {
      // Best-effort server-side revocation so the refresh token can't be
      // replayed later - doesn't block the UI on the network round trip.
      apiFetch("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken: storedRefreshToken }),
      }).catch(() => {});
    }
  }, [clearSession]);

  const updateUser = useCallback((patch: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      localStorage.setItem(USER_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken,
      loading,
      isAuthenticated: !!user && !user.isAdmin,
      login,
      loginWithOtp,
      loginWithGoogle,
      register,
      logout,
      updateUser,
    }),
    [user, accessToken, loading, login, loginWithOtp, loginWithGoogle, register, logout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}

export { ApiError };
