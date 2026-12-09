import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { CircleTabBar, Logo, Modal, ThemeToggle, cx, useSignedIn } from "@heartsoul/shared";
import { NavIcon, activeNavKey, useNavItems } from "../navigation";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

export default function Layout() {
  const { user, logout } = useSignedIn();
  const nav = useNavItems();
  const location = useLocation();
  const navigate = useNavigate();
  const [accountOpen, setAccountOpen] = useState(false);

  return (
    <div className="min-h-screen">
      {/* Tablet and up: the sidebar, unchanged. */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-line bg-surface md:block dark:bg-background-secondary">
        <div className="flex h-full flex-col">
          <div className="px-5 py-5">
            <Logo className="h-10" />
            <p className="mt-2 text-xs text-fg-secondary">Attendance admin</p>
          </div>
          <nav className="flex-1 space-y-1 px-3">
            {nav.map((item) => (
              <NavLink
                key={item.key}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cx(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
                    isActive
                      ? "bg-primary-soft text-primary-text shadow-[inset_2px_0_0_var(--primary)]"
                      : "text-fg-secondary hover:bg-surface-hover hover:text-fg",
                  )
                }
              >
                <NavIcon path={item.icon} />
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="border-t border-line p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-fg">{user.name}</p>
                <p className="truncate text-xs text-fg-secondary">{user.role_label}</p>
              </div>
              <ThemeToggle className="shrink-0" />
            </div>
            <div className="mt-3 flex gap-3 text-xs">
              <NavLink to="/change-password" className="text-fg-secondary hover:text-fg">
                Change password
              </NavLink>
              <button type="button" onClick={logout} className="font-medium text-primary-text hover:text-fg">
                Sign out
              </button>
            </div>
          </div>
        </div>
      </aside>

      <div className="md:pl-64">
        {/* Phones: slim header with the account menu; navigation lives in the bottom bar. */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-surface/90 px-4 py-2.5 backdrop-blur md:hidden">
          <Logo className="h-7" />
          <button
            type="button"
            onClick={() => setAccountOpen(true)}
            aria-label="Account"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft font-display text-sm font-semibold text-primary-text ring-1 ring-primary/30 transition-colors hover:bg-primary/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {initials(user.name)}
          </button>
        </header>

        {/* Bottom padding below md keeps content clear of the fixed bar (64px + home indicator). */}
        <main className="mx-auto max-w-7xl px-4 pb-[calc(64px+env(safe-area-inset-bottom)+1.5rem)] pt-6 sm:px-6 md:pb-8 md:pt-8 lg:px-8">
          <Outlet />
        </main>
      </div>

      <CircleTabBar
        className="md:hidden"
        items={nav.map((item) => ({
          key: item.key,
          label: item.label,
          shortLabel: item.shortLabel,
          accentColor: item.accentColor,
          icon: <NavIcon path={item.icon} />,
        }))}
        activeKey={activeNavKey(nav, location.pathname)}
        onChange={(key) => {
          const item = nav.find((i) => i.key === key);
          if (item) navigate(item.to);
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
