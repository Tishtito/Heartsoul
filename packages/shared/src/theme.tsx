import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

/** localStorage key; the inline script in each app's index.html reads the same key. */
export const THEME_STORAGE_KEY = "heartsoul.theme";

const BROWSER_BAR = { light: "#f8f6f0", dark: "#101010" } as const;

interface ThemeContextValue {
  /** What the user picked. */
  theme: ThemePreference;
  /** What is showing now ("system" resolved against the device setting). */
  resolved: ResolvedTheme;
  setTheme: (theme: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const media = () => window.matchMedia("(prefers-color-scheme: dark)");

function readPreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") return saved;
  } catch {
    /* storage blocked */
  }
  return "system";
}

function resolve(theme: ThemePreference): ResolvedTheme {
  if (theme === "system") return media().matches ? "dark" : "light";
  return theme;
}

function apply(resolved: ResolvedTheme) {
  document.documentElement.classList.toggle("dark", resolved === "dark");
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", BROWSER_BAR[resolved]));
}

/** Light / dark / follow-the-device theme, remembered per browser. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>(readPreference);
  const [resolved, setResolved] = useState<ResolvedTheme>(() => resolve(readPreference()));

  useEffect(() => {
    const update = () => {
      const next = resolve(theme);
      setResolved(next);
      apply(next);
    };
    update();
    if (theme !== "system") return undefined;
    const mq = media();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [theme]);

  const setTheme = useCallback((next: ThemePreference) => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* storage blocked: the choice lasts for this page only */
    }
    setThemeState(next);
  }, []);

  const value = useMemo(() => ({ theme, resolved, setTheme }), [theme, resolved, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
