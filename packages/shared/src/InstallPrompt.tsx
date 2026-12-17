import { useEffect, useState, useSyncExternalStore } from "react";
import { BrandMark } from "./AuthScreens";
import { Button, cx } from "./ui";

/** Chrome / Edge / Samsung Internet fire this when the site can be installed. Not in the TS DOM lib. */
export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_KEY = "heartsoul.install-dismissed";

/* The browser can fire `beforeinstallprompt` before React mounts, so listen from the moment this module loads. */
let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // we show our own reminder instead of the browser's mini-infobar
    deferred = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    notify();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function useInstallState() {
  return useSyncExternalStore(subscribe, () => (installed ? "installed" : deferred ? "ready" : "none"));
}

/** Already running as the installed app (home-screen / app window). */
function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** iPhone / iPad Safari: can add to home screen, but has no install API, so we show instructions. */
function isIosSafari() {
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const otherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
  return ios && !otherBrowser;
}

function wasDismissed() {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" className="inline h-4 w-4 -translate-y-px align-middle" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Share">
      <path d="M12 3v12M8 7l4-4 4 4" />
      <path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" />
    </svg>
  );
}

/**
 * Reminds people using the browser version to install the app. Shows on every visit until they install;
 * "Not now" hides it until the browser tab is closed. Never shows inside the installed app.
 */
export function InstallPrompt({ appName }: { appName: string }) {
  const state = useInstallState();
  const [dismissed, setDismissed] = useState(wasDismissed);
  const [visible, setVisible] = useState(false);
  const [ios] = useState(isIosSafari);
  const [standalone] = useState(isStandalone);

  const canShow = !standalone && !dismissed && state !== "installed" && (state === "ready" || ios);

  // Slide in a moment after load so it doesn't compete with the first paint.
  useEffect(() => {
    if (!canShow) return setVisible(false);
    const t = window.setTimeout(() => setVisible(true), 1500);
    return () => window.clearTimeout(t);
  }, [canShow]);

  if (!canShow) return null;

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* private mode: just hide for now */
    }
    setDismissed(true);
  };

  const install = async () => {
    const event = deferred;
    if (!event) return;
    await event.prompt();
    const { outcome } = await event.userChoice;
    deferred = null; // a prompt event can only be used once
    if (outcome === "accepted") installed = true;
    else dismiss();
    notify();
  };

  return (
    <div
      role="dialog"
      aria-label={`Install the ${appName} app`}
      className={cx(
        "fixed inset-x-3 z-40 mx-auto max-w-md transition-all duration-300 ease-out md:inset-x-auto md:right-6 md:bottom-6 md:w-96",
        "bottom-[calc(64px+env(safe-area-inset-bottom)+12px)]",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
      )}
    >
      <div className="flex gap-3 rounded-2xl border border-line bg-surface-elevated p-4 shadow-lg">
        <BrandMark className="h-12 w-12" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-fg">Get the {appName} app</p>
          {ios ? (
            <p className="mt-1 text-sm text-fg-secondary">
              Tap <ShareIcon /> <span className="font-medium text-fg">Share</span>, then{" "}
              <span className="font-medium text-fg">Add to Home Screen</span> to open it with one tap.
            </p>
          ) : (
            <p className="mt-1 text-sm text-fg-secondary">Install it on your home screen for quicker access.</p>
          )}
          <div className="mt-3 flex gap-2">
            {!ios && (
              <Button size="sm" onClick={install}>
                Install
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={dismiss}>
              {ios ? "Got it" : "Not now"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
