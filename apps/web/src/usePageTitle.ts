import { useEffect } from "react";
import { useSiteContent } from "./useSiteContent";

/** Sets the browser tab title: "Services · Heart and Soul Studio", or just the name on the home page. */
export function usePageTitle(page?: string) {
  const { content } = useSiteContent();
  const name = content.site.name;
  useEffect(() => {
    document.title = page ? `${page} · ${name}` : `${name} · ${content.site.tagline}`;
  }, [page, name, content.site.tagline]);
}
