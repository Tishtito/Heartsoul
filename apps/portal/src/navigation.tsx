/**
 * The portal's phone bottom-bar tabs, in one place.
 * Register and History act on the teacher's "current class": the one in the URL, else the last one
 * opened, else their only class. With none of those, they fall back to the class list.
 */
import { useEffect } from "react";
import { useLocation } from "react-router";
import { useApiData } from "@heartsoul/shared";
import { api } from "./api";

export interface NavItem {
  key: string;
  /** Route to open; `null` for tabs that open something else (Account). */
  to: string | null;
  label: string;
  icon: string;
  accentColor?: string;
  match: (pathname: string) => boolean;
}

const LAST_CLASS_KEY = "heartsoul.portal.lastClass";
const CLASS_ROUTE = /^\/classes\/(\d+)\/(register|report)\/?$/;

const ICONS = {
  classes: "M4 5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5Zm9 0a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V5ZM4 14a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-5Zm9 0a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-5Z",
  register: "M9 4h6m-6 0a2 2 0 0 0-2 2H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-1a2 2 0 0 0-2-2M9 4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 10 2 2 4-4",
  history: "M4 20V10m6 10V4m6 16v-7m4 7H2",
  account: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0",
};

interface ClassRef {
  id: number;
}

/** The class Register/History should open, or null when it can't be worked out. */
export function useCurrentClassId(): number | null {
  const { pathname } = useLocation();
  const { data: classes } = useApiData(() => api.get<ClassRef[]>("/my/classes"), []);
  const fromUrl = Number(pathname.match(CLASS_ROUTE)?.[1]) || null;

  useEffect(() => {
    if (fromUrl) localStorage.setItem(LAST_CLASS_KEY, String(fromUrl));
  }, [fromUrl]);

  if (fromUrl) return fromUrl;
  const ids = classes?.map((c) => c.id) ?? [];
  const saved = Number(localStorage.getItem(LAST_CLASS_KEY)) || null;
  if (saved && ids.includes(saved)) return saved;
  return ids.length === 1 ? ids[0] : null;
}

export function useNavItems(): NavItem[] {
  const classId = useCurrentClassId();
  const classRoute = (page: string) => (classId ? `/classes/${classId}/${page}` : "/");
  return [
    { key: "classes", to: "/", label: "Classes", icon: ICONS.classes, match: (p) => p === "/" },
    { key: "register", to: classRoute("register"), label: "Register", icon: ICONS.register, match: (p) => CLASS_ROUTE.exec(p)?.[2] === "register" },
    { key: "history", to: classRoute("report"), label: "History", icon: ICONS.history, match: (p) => CLASS_ROUTE.exec(p)?.[2] === "report" },
    { key: "account", to: null, label: "Account", icon: ICONS.account, match: () => false },
  ];
}

export function NavIcon({ path, className = "h-5 w-5" }: { path: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
