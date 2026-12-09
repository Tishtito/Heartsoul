import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Navigate, useLocation } from "react-router";
import { FullPageSpinner } from "./ui.jsx";

const AuthContext = createContext(null);

/**
 * Keeps the signed-in user. `app` is "admin" or "portal" and is sent at login,
 * so the server only lets the right kind of user into each app.
 */
export function AuthProvider({ api, app, children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(api.getToken()));

  useEffect(() => {
    api.setUnauthorizedHandler(() => setUser(null));
    if (!api.getToken()) return;
    api
      .get("/auth/me")
      .then((res) => setUser(res.user))
      .catch(() => api.setToken(null))
      .finally(() => setLoading(false));
  }, [api]);

  const login = useCallback(
    async (login, password) => {
      const res = await api.post("/auth/login", { login, password, app });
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

  const value = useMemo(() => ({ user, setUser, login, logout, loading, api }), [user, login, logout, loading, api]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

/** Sends signed-out users to /login, and users with a temporary password to /change-password. */
export function RequireAuth({ children, roles }) {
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
