import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { API_URL } from "./api";
import { DEFAULT_CONTENT, SECTION_KEYS, type SiteContent, type Slide, type TeamMember } from "./content";

interface SiteContentState {
  content: SiteContent;
  /** True once the API answered (false while loading, and stays false if it failed: defaults are shown). */
  loaded: boolean;
}

const SiteContentContext = createContext<SiteContentState>({ content: DEFAULT_CONTENT, loaded: false });

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Lays each section the API sent over the defaults, so a missing or malformed field never breaks a page. */
function merge(data: unknown): SiteContent {
  if (!isObject(data)) return DEFAULT_CONTENT;
  const next = { ...DEFAULT_CONTENT } as SiteContent;
  for (const key of SECTION_KEYS) {
    const section = data[key];
    if (!isObject(section)) continue;
    const base = DEFAULT_CONTENT[key] as unknown as Record<string, unknown>;
    const merged: Record<string, unknown> = { ...base };
    for (const [field, value] of Object.entries(section)) {
      if (!(field in base) || value === null || value === undefined) continue;
      // Keep the default when the type does not match (e.g. a list that came back as something else).
      if (Array.isArray(base[field]) !== Array.isArray(value) || typeof base[field] !== typeof value) continue;
      merged[field] = value;
    }
    (next as unknown as Record<string, unknown>)[key] = merged;
  }
  if (Array.isArray(data.slides)) {
    next.slides = data.slides.filter(
      (s): s is Slide => isObject(s) && typeof s.image_url === "string" && s.image_url !== "",
    );
  }
  if (Array.isArray(data.team_members)) {
    next.team_members = data.team_members.filter(
      (m): m is TeamMember => isObject(m) && typeof m.name === "string" && m.name !== "" && typeof m.role === "string",
    );
  }
  const seconds = Number(next.site.slide_seconds);
  next.site = { ...next.site, slide_seconds: Number.isFinite(seconds) ? Math.min(30, Math.max(3, seconds)) : 6 };
  return next;
}

export function SiteContentProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SiteContentState>({ content: DEFAULT_CONTENT, loaded: false });

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/website`, { headers: { Accept: "application/json" }, signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((data: unknown) => setState({ content: merge(data), loaded: true }))
      .catch(() => {
        // Keep the built-in defaults; the site stays fully usable without the API.
      });
    return () => controller.abort();
  }, []);

  return <SiteContentContext.Provider value={state}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent(): SiteContentState {
  return useContext(SiteContentContext);
}
