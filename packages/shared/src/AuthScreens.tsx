import { useState, type FormEvent, type ReactNode } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { useAuth } from "./auth";
import { ApiError } from "./api";
import type { User } from "./types";
import { Alert, Button, Input, PasswordInput, ThemeToggle, cx } from "./ui";

/** The app icon: the logo's dancer on a dark tile. Files are served from each app's public/brand folder. */
export function BrandMark({ className = "h-10 w-10" }: { className?: string }) {
  return <img src="/brand/icon.svg" alt="" className={cx("shrink-0 rounded-[22%]", className)} />;
}

/** "Heart and Soul Studio" on one line with the dancer. Swaps to white lettering in dark mode. */
export function Logo({ className = "h-9" }: { className?: string }) {
  return (
    <>
      <img src="/brand/logo-horizontal.svg" alt="Heart and Soul Studio" className={cx("w-auto dark:hidden", className)} />
      <img src="/brand/logo-horizontal-light.svg" alt="Heart and Soul Studio" className={cx("hidden w-auto dark:block", className)} />
    </>
  );
}

/** The full stacked logo, as designed. Swaps to white lettering in dark mode. */
export function LogoFull({ className = "h-28" }: { className?: string }) {
  return (
    <>
      <img src="/brand/logo.svg" alt="Heart and Soul Studio" className={cx("w-auto dark:hidden", className)} />
      <img src="/brand/logo-light.svg" alt="Heart and Soul Studio" className={cx("hidden w-auto dark:block", className)} />
    </>
  );
}

function AuthShell({ title, subtitle, children }: { title: ReactNode; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <ThemeToggle className="absolute right-4 top-4" />
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <LogoFull className="h-32" />
          <h1 className="mt-6 font-display text-2xl font-semibold text-fg">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-fg-secondary">{subtitle}</p>}
        </div>
        <div className="rounded-2xl bg-surface p-6 shadow-sm ring-1 ring-line dark:shadow-none">{children}</div>
        <p className="mt-6 text-center text-xs text-fg-muted">Heart and Soul attendance · Built by CodepassTech</p>
      </div>
    </div>
  );
}

export function LoginScreen({ title, subtitle }: { title: ReactNode; subtitle?: ReactNode }) {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ login: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const u = await login(form.login, form.password);
      navigate(u.must_change_password ? "/change-password" : (location.state as { from?: string } | null)?.from || "/", { replace: true });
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
        <PasswordInput
          label="Password"
          autoComplete="current-password"
          required
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <Button type="submit" loading={busy} className="w-full" size="lg">
          Sign in
        </Button>
        <p className="text-center text-xs text-fg-secondary">Forgot your password? Ask your school administrator to reset it.</p>
      </form>
    </AuthShell>
  );
}

export function ChangePasswordScreen() {
  const { user, setUser, logout, api } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ current_password: "", password: "", password_confirmation: "" });
  const [error, setError] = useState<ApiError | Error | null>(null);
  const [busy, setBusy] = useState(false);

  if (!user) return <Navigate to="/login" replace />;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api.post<{ user: User }>("/auth/change-password", form);
      setUser(res.user);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Could not change the password."));
    } finally {
      setBusy(false);
    }
  };

  const fieldError = (name: string) => (error instanceof ApiError ? error.field(name) : undefined);

  return (
    <AuthShell
      title={user.must_change_password ? "Set your password" : "Change password"}
      subtitle={user.must_change_password ? "You signed in with a temporary password. Choose your own to continue." : undefined}
    >
      <form onSubmit={submit} className="space-y-4">
        {error && !fieldError("password") && !fieldError("current_password") && <Alert>{error.message}</Alert>}
        <PasswordInput
          label={user.must_change_password ? "Temporary password" : "Current password"}
          required
          autoComplete="current-password"
          value={form.current_password}
          error={fieldError("current_password")}
          onChange={(e) => setForm({ ...form, current_password: e.target.value })}
        />
        <PasswordInput
          label="New password"
          required
          autoComplete="new-password"
          hint="At least 8 characters, with letters and numbers."
          value={form.password}
          error={fieldError("password")}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <PasswordInput
          label="Confirm new password"
          required
          autoComplete="new-password"
          value={form.password_confirmation}
          onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })}
        />
        <Button type="submit" loading={busy} className="w-full" size="lg">
          Save password
        </Button>
        <button type="button" onClick={logout} className="w-full text-center text-sm text-fg-secondary transition-colors hover:text-fg">
          Sign out
        </button>
      </form>
    </AuthShell>
  );
}
