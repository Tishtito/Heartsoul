import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import type { Api } from "./api";
import type { AuthResponse, Role, User } from "./types";
import { FullPageSpinner } from "./ui";

export interface AuthContextValue {
  user: User | null;
  setUser: (user: User | null) => void;
  login: (login: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  loading: boolean;
  api: Api;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  api: Api;
  /** Sent at login, so the server only lets the right kind of user into each app. */
  app: "admin" | "portal";
  children: ReactNode;
}

/** Keeps the signed-in user. */
export function AuthProvider({ api, app, children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(api.getToken()));

  useEffect(() => {
    api.setUnauthorizedHandler(() => setUser(null));
    if (!api.getToken()) return;
    api
      .get<{ user: User }>("/auth/me")
      .then((res) => setUser(res.user))
      .catch(() => api.setToken(null))
      .finally(() => setLoading(false));
  }, [api]);

  const login = useCallback(
    async (login: string, password: string) => {
      const res = await api.post<AuthResponse>("/auth/login", { login, password, app });
      api.setToken(res.token);
      setUser(res.user);
      return res.user;
    },
    [api, app],
  );

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      /* already signed out */
    }
    api.setToken(null);
    setUser(null);
  }, [api]);

  const value = useMemo<AuthContextValue>(() => ({ user, setUser, login, logout, loading, api }), [user, login, logout, loading, api]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

/**
 * Like useAuth(), but for screens inside <RequireAuth>, where a user is always signed in.
 * Saves a `user?.` check on every page.
 */
export function useSignedIn(): AuthContextValue & { user: User } {
  const ctx = useAuth();
  if (!ctx.user) throw new Error("useSignedIn must be used inside <RequireAuth>");
  return ctx as AuthContextValue & { user: User };
}

interface RequireAuthProps {
  children: ReactNode;
  roles?: Role[];
}

/** Sends signed-out users to /login, and users with a temporary password to /change-password. */
export function RequireAuth({ children, roles }: RequireAuthProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.must_change_password && location.pathname !== "/change-password") {
    return <Navigate to="/change-password" replace />;
  }
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}
