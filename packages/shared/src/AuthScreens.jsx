import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { useAuth } from "./auth.jsx";
import { ApiError } from "./api.js";
import { Alert, Button, Input } from "./ui.jsx";

export function BrandMark({ className = "h-10 w-10" }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="11" className="fill-brand-600" />
      <path
        d="M20 29.5s-8.5-5.2-8.5-11.1A4.9 4.9 0 0 1 20 15.6a4.9 4.9 0 0 1 8.5 2.8c0 5.9-8.5 11.1-8.5 11.1Z"
        className="fill-white"
      />
      <path d="m16.6 19.6 2.4 2.4 4.6-4.6" fill="none" className="stroke-brand-600" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function AuthShell({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-stone-50 to-accent-50 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandMark className="h-12 w-12" />
          <h1 className="mt-4 font-display text-2xl font-semibold text-stone-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-stone-500">{subtitle}</p>}
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">{children}</div>
        <p className="mt-6 text-center text-xs text-stone-400">HeartSoul Attendance · Built by CodepassTech</p>
      </div>
    </div>
  );
}

export function LoginScreen({ title, subtitle }) {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ login: "", password: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const u = await login(form.login, form.password);
      navigate(u.must_change_password ? "/change-password" : location.state?.from || "/", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.field("login") || err.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title={title} subtitle={subtitle}>
      <form onSubmit={submit} className="space-y-4">
        <Alert>{error}</Alert>
        <Input
          label="Email or phone number"
          autoComplete="username"
          required
          value={form.login}
          onChange={(e) => setForm({ ...form, login: e.target.value })}
          placeholder="name@school.com or 07XX XXX XXX"
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <Button type="submit" loading={busy} className="w-full" size="lg">
          Sign in
        </Button>
        <p className="text-center text-xs text-stone-500">Forgot your password? Ask your school administrator to reset it.</p>
      </form>
    </AuthShell>
  );
}

export function ChangePasswordScreen() {
  const { user, setUser, logout, api } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ current_password: "", password: "", password_confirmation: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!user) return <Navigate to="/login" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api.post("/auth/change-password", form);
      setUser(res.user);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const fieldError = (name) => (error instanceof ApiError ? error.field(name) : undefined);

  return (
    <AuthShell
      title={user.must_change_password ? "Set your password" : "Change password"}
      subtitle={user.must_change_password ? "You signed in with a temporary password. Choose your own to continue." : undefined}
    >
      <form onSubmit={submit} className="space-y-4">
        {error && !error.errors?.password && !error.errors?.current_password && <Alert>{error.message}</Alert>}
        <Input
          label={user.must_change_password ? "Temporary password" : "Current password"}
          type="password"
          required
          autoComplete="current-password"
          value={form.current_password}
          error={fieldError("current_password")}
          onChange={(e) => setForm({ ...form, current_password: e.target.value })}
        />
        <Input
          label="New password"
          type="password"
          required
          autoComplete="new-password"
          hint="At least 8 characters, with letters and numbers."
          value={form.password}
          error={fieldError("password")}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <Input
          label="Confirm new password"
          type="password"
          required
          autoComplete="new-password"
          value={form.password_confirmation}
          onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })}
        />
        <Button type="submit" loading={busy} className="w-full" size="lg">
          Save password
        </Button>
        <button type="button" onClick={logout} className="w-full text-center text-sm text-stone-500 hover:text-stone-700">
          Sign out
        </button>
      </form>
    </AuthShell>
  );
}
