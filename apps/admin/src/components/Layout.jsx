import { useState } from "react";
import { NavLink, Outlet } from "react-router";
import { BrandMark, cx, useAuth } from "@heartsoul/shared";

const icons = {
  dashboard: "M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  reports: "M4 20V10m6 10V4m6 16v-7m4 7H2",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2-1.2L14.5 3h-4l-.4 2.6a7.6 7.6 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2 1.2l.4 2.6h4l.4-2.6a7.6 7.6 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z",
  admins: "M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1m17-8 2 2 4-4M9 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  audit: "M9 12h6m-6 4h6M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z",
};

function Icon({ path }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0">
      <path d={path} />
    </svg>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const isSuper = user.role === "super_admin";

  const nav = [
    { to: "/", label: "Schools", icon: icons.dashboard, end: true },
    { to: "/reports", label: "Reports", icon: icons.reports },
    { to: "/settings", label: "Settings", icon: icons.settings },
    ...(isSuper
      ? [
          { to: "/admins", label: "Administrators", icon: icons.admins },
          { to: "/audit-log", label: "Audit log", icon: icons.audit },
        ]
      : []),
  ];

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5">
        <BrandMark className="h-9 w-9" />
        <div>
          <p className="font-display text-lg font-semibold leading-tight text-stone-900">HeartSoul</p>
          <p className="text-xs text-stone-500">Attendance admin</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              cx(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
                isActive ? "bg-brand-50 text-brand-700" : "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
              )
            }
          >
            <Icon path={item.icon} />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-stone-200 p-4">
        <p className="truncate text-sm font-medium text-stone-900">{user.name}</p>
        <p className="truncate text-xs text-stone-500">{user.role_label}</p>
        <div className="mt-3 flex gap-3 text-xs">
          <NavLink to="/change-password" className="text-stone-500 hover:text-stone-800">
            Change password
          </NavLink>
          <button type="button" onClick={logout} className="text-brand-700 hover:text-brand-800">
            Sign out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-stone-200 bg-white lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-stone-900/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-white shadow-xl">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-stone-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button type="button" onClick={() => setOpen(true)} className="rounded-md p-1.5 text-stone-600 hover:bg-stone-100" aria-label="Open menu">
            <Icon path="M4 6h16M4 12h16M4 18h16" />
          </button>
          <BrandMark className="h-7 w-7" />
          <span className="font-display font-semibold">HeartSoul</span>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
