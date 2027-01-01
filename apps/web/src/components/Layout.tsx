import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { useSiteContent } from "../useSiteContent";

export const NAV = [
  { to: "/", label: "Home" },
  { to: "/services", label: "Services" },
  { to: "/about", label: "About" },
  { to: "/team", label: "Team" },
  { to: "/testimonials", label: "Testimonials" },
  { to: "/contact", label: "Contact" },
];

function Header({ overlay }: { overlay: boolean }) {
  const { content } = useSiteContent();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  // Close the mobile menu on navigation and on Escape.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={
        overlay
          ? "absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-ink/60 to-transparent"
          : "sticky top-0 z-30 bg-ink shadow-[0_1px_0_rgba(255,255,255,0.06)]"
      }
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8 sm:py-5">
        <Link to="/" aria-label={`${content.site.name} home`} className="shrink-0">
          <img src="/brand/logo-horizontal-light.svg" alt={content.site.name} className="h-9 w-auto sm:h-11" />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === "/"}
              className={({ isActive }) =>
                `relative rounded-full px-4 py-2 text-[15px] font-semibold transition-colors ${
                  isActive ? "text-sun after:absolute after:inset-x-4 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-sun" : "text-white/80 hover:text-white"
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
          <Link to="/contact" className="ml-3 rounded-full bg-sun px-5 py-2.5 text-[15px] font-bold text-ink transition-colors hover:bg-sun-deep">
            {content.home.hero_primary_label}
          </Link>
        </nav>

        <button
          type="button"
          className="-mr-2 rounded-lg p-2 text-white lg:hidden"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
        >
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {open && (
        <nav id="mobile-menu" aria-label="Main" className="mx-4 mb-4 rounded-2xl bg-ink p-2 shadow-2xl ring-1 ring-white/10 lg:hidden">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === "/"}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-xl px-4 py-3.5 text-lg font-semibold ${
                  isActive ? "bg-white/5 text-sun" : "text-white/85 hover:bg-white/5"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {n.label}
                  {isActive && <span className="h-2 w-2 rounded-full bg-sun" aria-hidden="true" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const { content } = useSiteContent();
  const { site } = content;
  return (
    <footer className="bg-ink text-white/70">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr] md:py-20">
        <div>
          <img src="/brand/logo-light.svg" alt={site.name} className="h-28 w-auto" />
          <p className="mt-5 font-display text-xl text-white">{site.tagline}</p>
          <p className="mt-3 max-w-[40ch] text-sm leading-relaxed">{site.footer_text}</p>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-sun">Visit and contact</h2>
          <ul className="mt-5 space-y-3 text-[15px]">
            <li>
              <a href={`mailto:${site.email}`} className="break-all text-white hover:text-sun">
                {site.email}
              </a>
            </li>
            <li>
              <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="text-white hover:text-sun">
                {site.phone}
              </a>
            </li>
            <li>{site.location}</li>
            <li>{site.hours}</li>
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-sun">Explore</h2>
          <ul className="mt-5 space-y-3 text-[15px]">
            {NAV.map((n) => (
              <li key={n.to}>
                <Link to={n.to} className="text-white hover:text-sun">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-5 py-6 text-sm sm:px-8">
          © {new Date().getFullYear()} {site.name}. Website by CodepassTech.
        </p>
      </div>
    </footer>
  );
}

export default function Layout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return (
    <div className="flex min-h-svh flex-col">
      <a href="#main" className="sr-only z-50 rounded-lg bg-sun px-4 py-2 font-semibold text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <Header overlay={pathname === "/"} />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
