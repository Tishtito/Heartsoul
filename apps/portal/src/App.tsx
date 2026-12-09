import { useState } from "react";
import { Link, Outlet, Route, Routes, useLocation, useNavigate } from "react-router";
import { BrandMark, ChangePasswordScreen, CircleTabBar, LoginScreen, Logo, Modal, RequireAuth, ThemeToggle, useSignedIn } from "@heartsoul/shared";
import { NavIcon, useNavItems } from "./navigation";
import HomePage from "./pages/HomePage";
import RegisterPage from "./pages/RegisterPage";
import ClassReportPage from "./pages/ClassReportPage";

function Shell() {
  const { user, logout } = useSignedIn();
  const nav = useNavItems();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [accountOpen, setAccountOpen] = useState(false);
  const activeKey = accountOpen ? "account" : (nav.find((item) => item.match(pathname))?.key ?? null);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <Link to="/" className="flex items-center" aria-label="My classes">
            <BrandMark className="h-9 w-9 sm:hidden" />
            <span className="hidden sm:contents">
              <Logo className="h-9" />
            </span>
          </Link>
          <div className="ml-auto hidden items-center gap-3 text-sm md:flex">
            <span className="hidden text-fg-secondary sm:inline">{user.name}</span>
            <Link to="/change-password" className="text-fg-secondary hover:text-fg">
              Password
            </Link>
            <ThemeToggle />
            <button type="button" onClick={logout} className="font-medium text-primary-text hover:text-fg">
              Sign out
            </button>
          </div>
        </div>
      </header>
      {/* Below md the page also has to clear the fixed tab bar (64px + home indicator). */}
      <main className="mx-auto max-w-3xl px-4 pb-[calc(64px+env(safe-area-inset-bottom)+8rem)] pt-5 md:pb-32">
        <Outlet />
      </main>

      <CircleTabBar
        className="md:hidden"
        items={nav.map((item) => ({ key: item.key, label: item.label, accentColor: item.accentColor, icon: <NavIcon path={item.icon} /> }))}
        activeKey={activeKey}
        onChange={(key) => {
          const item = nav.find((i) => i.key === key);
          if (!item) return;
          if (item.to === null) setAccountOpen(true);
          else navigate(item.to);
        }}
      />

      <Modal open={accountOpen} onClose={() => setAccountOpen(false)} title="Account" size="sm">
        <div className="space-y-5">
          <div>
            <p className="font-medium text-fg">{user.name}</p>
            <p className="text-sm text-fg-secondary">{user.role_label}</p>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-fg-secondary">Theme</span>
            <ThemeToggle />
          </div>
          <div className="flex flex-col gap-2 border-t border-line pt-4">
            <Link
              to="/change-password"
              onClick={() => setAccountOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-fg transition-colors hover:bg-surface-hover"
            >
              Change password
            </Link>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-primary-text transition-colors hover:bg-surface-hover"
            >
              Sign out
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginScreen title="Teacher portal" subtitle="Take and sign your class register" />} />
      <Route path="/change-password" element={<ChangePasswordScreen />} />
      <Route
        element={
          <RequireAuth>
            <Shell />
          </RequireAuth>
        }
      >
        <Route index element={<HomePage />} />
        <Route path="classes/:classId/register" element={<RegisterPage />} />
        <Route path="classes/:classId/report" element={<ClassReportPage />} />
        <Route path="*" element={<p className="text-fg-secondary">Page not found.</p>} />
      </Route>
    </Routes>
  );
}
