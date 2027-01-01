/** Super Admins edit the public website's text and home page slideshow. See docs/website-api.md. */
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Alert, Button, Modal, PageHeader, Spinner, Tabs, useApiData } from "@heartsoul/shared";
import { api } from "../api";
import type { WebsiteContent, WebsiteSections } from "../types";
import SlidesTab from "./website/SlidesTab";
import TeamTab from "./website/TeamTab";
import { AboutForm, ContactForm, HomeForm, ServicesForm, SiteForm, TestimonialsForm } from "./website/SectionForms";

type Tab = "slides" | "home" | "services" | "about" | "team" | "testimonials" | "contact" | "site";

const TABS: { value: Tab; label: string }[] = [
  { value: "slides", label: "Slideshow" },
  { value: "home", label: "Home" },
  { value: "services", label: "Services" },
  { value: "about", label: "About" },
  { value: "team", label: "Team" },
  { value: "testimonials", label: "Testimonials" },
  { value: "contact", label: "Contact" },
  { value: "site", label: "Site details" },
];

const isTab = (v: string | null): v is Tab => TABS.some((t) => t.value === v);

const WEB_URL = import.meta.env.VITE_WEB_URL || "http://localhost:5175";

export default function WebsitePage() {
  const [params, setParams] = useSearchParams();
  const requested = params.get("tab");
  const tab: Tab = isTab(requested) ? requested : "slides";

  // GET /website is public; the shared client works fine for it.
  const { data: content, loading, error, reload, setData } = useApiData(() => api.get<WebsiteContent>("/website"), []);
  const [dirty, setDirty] = useState(false);
  const [pendingTab, setPendingTab] = useState<Tab | null>(null);

  // Closing or reloading the browser tab with unsaved edits: let the browser ask.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const goTo = (next: Tab) => {
    setDirty(false);
    setPendingTab(null);
    setParams({ tab: next });
  };

  const changeTab = (next: Tab) => {
    if (next === tab) return;
    if (dirty) setPendingTab(next);
    else goTo(next);
  };

  const onDirtyChange = useCallback((d: boolean) => setDirty(d), []);

  /** Keep the loaded copy current so returning to a tab shows what was saved. */
  const saved =
    <K extends keyof WebsiteSections>(key: K) =>
    (section: WebsiteSections[K]) => {
      if (content) setData({ ...content, [key]: section });
    };

  const formProps = <K extends keyof WebsiteSections>(key: K) => ({
    initial: content![key],
    onSaved: saved(key),
    onDirtyChange,
  });

  const renderSection = () => {
    if (loading && !content) {
      return (
        <div className="flex justify-center py-10 text-primary">
          <Spinner />
        </div>
      );
    }
    if (!content) {
      return (
        <Alert>
          {error?.message || "Could not load the website content."}{" "}
          <button type="button" className="font-medium underline" onClick={reload}>
            Try again
          </button>
        </Alert>
      );
    }
    switch (tab) {
      case "home":
        return <HomeForm {...formProps("home")} />;
      case "services":
        return <ServicesForm {...formProps("services")} />;
      case "about":
        return <AboutForm {...formProps("about")} />;
      case "team":
        return <TeamTab {...formProps("team")} />;
      case "testimonials":
        return <TestimonialsForm {...formProps("testimonials")} />;
      case "contact":
        return <ContactForm {...formProps("contact")} />;
      case "site":
        return <SiteForm {...formProps("site")} />;
      default:
        return null;
    }
  };

  return (
    <>
      <PageHeader
        title="Website"
        subtitle="Edit the words and photos on the company website. Changes show the next time a visitor opens a page."
        actions={
          <a
            href={WEB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-secondary px-3.5 py-2 text-sm font-medium text-fg ring-1 ring-inset ring-line transition-colors hover:bg-secondary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            View website
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
              <path d="M14 4h6v6m0-6-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
            </svg>
          </a>
        }
      />

      <Tabs tabs={TABS} value={tab} onChange={changeTab} />

      {tab === "slides" ? <SlidesTab /> : <div key={tab}>{renderSection()}</div>}

      <Modal
        open={pendingTab !== null}
        onClose={() => setPendingTab(null)}
        title="Leave without saving?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPendingTab(null)}>
              Keep editing
            </Button>
            <Button variant="danger" onClick={() => pendingTab && goTo(pendingTab)}>
              Discard changes
            </Button>
          </>
        }
      >
        <p className="text-sm text-fg-secondary">You have changes on this tab that haven't been saved. If you leave now, they will be lost.</p>
      </Modal>
    </>
  );
}
