/**
 * The admin app's navigation, in one place. Both the sidebar (tablet and up) and the
 * phone bottom bar read from NAV_ITEMS, so adding or removing an entry here updates both.
 */
import { useSignedIn } from "@heartsoul/shared";

export interface NavItem {
  key: string;
  to: string;
  label: string;
  /** Shorter label for the phone bottom bar, where space is tight. */
  shortLabel?: string;
  /** SVG path data on a 24×24 grid, drawn as a 1.7px stroke. */
  icon: string;
  /** Sidebar link is only active on an exact match (react-router's `end`). */
  end?: boolean;
  /** Only shown to Super Admins. */
  superOnly?: boolean;
  /** Colour of the ring around the bottom bar's circle; defaults to the theme gold. */
  accentColor?: string;
  /** Which URLs count as this tab in the bottom bar. */
  match: (pathname: string) => boolean;
}

const startsWith = (prefix: string) => (p: string) => p === prefix || p.startsWith(`${prefix}/`);

export const NAV_ITEMS: NavItem[] = [
  {
    key: "schools",
    to: "/",
    label: "Schools",
    icon: "M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10",
    end: true,
    match: (p) => p === "/" || p.startsWith("/schools/"),
  },
  {
    key: "reports",
    to: "/reports",
    label: "Reports",
    icon: "M4 20V10m6 10V4m6 16v-7m4 7H2",
    match: startsWith("/reports"),
  },
  {
    key: "settings",
    to: "/settings",
    label: "Settings",
    icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2-1.2L14.5 3h-4l-.4 2.6a7.6 7.6 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2 1.2l.4 2.6h4l.4-2.6a7.6 7.6 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z",
    match: startsWith("/settings"),
  },
  {
    key: "website",
    to: "/website",
    label: "Website",
    icon: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-9-9h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3Z",
    superOnly: true,
    match: startsWith("/website"),
  },
  {
    key: "admins",
    to: "/admins",
    label: "Administrators",
    shortLabel: "Admins",
    icon: "M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1m17-8 2 2 4-4M9 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
    superOnly: true,
    match: startsWith("/admins"),
  },
  {
    key: "audit",
    to: "/audit-log",
    label: "Audit log",
    shortLabel: "Audit",
    icon: "M9 12h6m-6 4h6M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z",
    superOnly: true,
    match: startsWith("/audit-log"),
  },
];

/** The entries the signed-in user may see. */
export function useNavItems(): NavItem[] {
  const { user } = useSignedIn();
  const isSuper = user.role === "super_admin";
  return NAV_ITEMS.filter((item) => !item.superOnly || isSuper);
}

/** Key of the entry that owns this URL, if any. */
export function activeNavKey(items: NavItem[], pathname: string): string | null {
  return items.find((item) => item.match(pathname))?.key ?? null;
}

export function NavIcon({ path, className = "h-5 w-5" }: { path: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
