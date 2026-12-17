import { useCallback, useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import logoSvg from "../../../../packages/shared/brand/logo.svg?raw";

/**
 * Logo splash: the dancer drops in, then "Heart", "and", "Soul" and "STUDIO" drop one after another until the
 * full logo stands, then the overlay fades away to reveal the page. Plays once per browser session.
 */

const STORAGE_KEY = "heartsoul.splash";

const DANCER_MS = 750; // dancer drop
const WORD_START_MS = 450; // first word starts while the dancer is landing
const WORD_STAGGER_MS = 250;
const WORD_MS = 650;
const HOLD_MS = 600; // full logo on screen
const FADE_MS = 500;
const REDUCED_HOLD_MS = 900;

interface LogoPart {
  fill: string;
  d: string;
  /** Bounding box in the logo's viewBox units. */
  box: { x: number; y: number; w: number; h: number };
}

/** Reads the viewBox and paths out of logo.svg; the paths use absolute M/L/Z commands, so every number pair is a point. */
function parseLogo(svg: string): { viewBox: string; dancer: LogoPart | undefined; words: LogoPart[] } {
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? "0 0 100 100";
  const parts: LogoPart[] = [];
  for (const tag of svg.match(/<path\b[^>]*>/g) ?? []) {
    const d = /\sd="([^"]+)"/.exec(tag)?.[1];
    if (!d) continue;
    const fill = /\sfill="([^"]+)"/.exec(tag)?.[1] ?? "#1A1A1A";
    const nums = (d.match(/-?\d*\.?\d+(?:e-?\d+)?/gi) ?? []).map(Number);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i + 1 < nums.length; i += 2) {
      minX = Math.min(minX, nums[i]);
      maxX = Math.max(maxX, nums[i]);
      minY = Math.min(minY, nums[i + 1]);
      maxY = Math.max(maxY, nums[i + 1]);
    }
    parts.push({ fill, d, box: { x: minX, y: minY, w: maxX - minX, h: maxY - minY } });
  }
  // The dancer is the yellow path; the dark ones are the wordmark lines.
  const dancer = parts.find((p) => p.fill.toUpperCase() === "#FDD908");
  // Words top-to-bottom ("Heart", "and", "Soul", "STUDIO"), left-to-right for any that share a line.
  const words = parts
    .filter((p) => p !== dancer)
    .sort((a, b) => (Math.abs(a.box.y - b.box.y) > Math.min(a.box.h, b.box.h) / 2 ? a.box.y - b.box.y : a.box.x - b.box.x));
  return { viewBox, dancer, words };
}

const LOGO = parseLogo(logoSvg);
/**
 * On the black splash the wordmark is light, as in logo-light.svg: white, with "STUDIO" in the ribbon gold.
 * The words are sorted top to bottom, so the last one is "STUDIO".
 */
const wordFill = (index: number) => (index === LOGO.words.length - 1 ? "var(--color-gold)" : "#FFFFFF");

const TOTAL_ASSEMBLE_MS = Math.max(DANCER_MS, WORD_START_MS + Math.max(0, LOGO.words.length - 1) * WORD_STAGGER_MS + WORD_MS);

function alreadyPlayed(): boolean {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false; // storage blocked: show it (it just cannot be remembered)
  }
}

function rememberPlayed() {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, "1");
  } catch {
    /* storage blocked */
  }
}

/** Whether the splash is (still) on screen; decided once when the page loads. */
let splashShowing = typeof window !== "undefined" && !alreadyPlayed();
const listeners = new Set<() => void>();
function setSplashShowing(value: boolean) {
  if (splashShowing === value) return;
  splashShowing = value;
  listeners.forEach((l) => l());
}

/** True while the logo splash covers the page (the hero slideshow waits for it). */
export function useSplashShowing(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => splashShowing,
    () => false,
  );
}

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export default function Splash() {
  // Decided before the first render (module load), so the page never flashes before the splash.
  const [phase, setPhase] = useState<"play" | "leave" | "done">(() => (splashShowing ? "play" : "done"));

  const leave = useCallback(() => setPhase((p) => (p === "play" ? "leave" : p)), []);

  // While showing: lock scrolling and hold back the hero's own entrance animation (see index.css).
  const showing = phase !== "done";
  useLayoutEffect(() => {
    if (!showing) return;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = overflow;
    };
  }, [showing]);

  // The hero dancer waits while the logo assembles, then leaps in as the splash fades out.
  const playing = phase === "play";
  useLayoutEffect(() => {
    if (!playing) return;
    const root = document.documentElement;
    root.dataset.splash = "on";
    return () => {
      delete root.dataset.splash;
    };
  }, [playing]);

  useEffect(() => {
    if (phase !== "play") return;
    rememberPlayed();
    const timer = window.setTimeout(leave, reducedMotion() ? REDUCED_HOLD_MS : TOTAL_ASSEMBLE_MS + HOLD_MS);
    const onKey = () => leave();
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [phase, leave]);

  useEffect(() => {
    if (phase !== "leave") return;
    setSplashShowing(false);
    const timer = window.setTimeout(() => setPhase("done"), FADE_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  if (!showing) return null;

  return (
    <div
      className={`splash fixed inset-0 z-50 flex cursor-pointer items-center justify-center overflow-hidden bg-ink transition-opacity ease-out ${phase === "leave" ? "opacity-0" : "opacity-100"}`}
      style={{ transitionDuration: `${FADE_MS}ms` }}
      onClick={leave}
      aria-hidden="true"
    >
      {/* A touch of gold: the hero's ribbons, very faint, and a soft glow behind the logo. */}
      <img src="/brand/wave-ribbon.webp" alt="" className="splash-glow pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.18]" />
      <div
        className="splash-glow pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[min(90vw,640px)] -translate-x-1/2 -translate-y-1/2"
        style={{ background: "radial-gradient(closest-side, rgb(184 146 58 / 0.28), transparent)" }}
      />
      <svg viewBox={LOGO.viewBox} className="splash-logo relative h-auto w-[min(80vw,520px)] max-h-[70svh] overflow-visible" role="presentation">
        {LOGO.dancer && (
          <g className="splash-dancer" style={{ animationDuration: `${DANCER_MS}ms` }}>
            <path fill={LOGO.dancer.fill} fillRule="evenodd" d={LOGO.dancer.d} />
          </g>
        )}
        {LOGO.words.map((w, i) => (
          <g key={i} className="splash-word" style={{ animationDelay: `${WORD_START_MS + i * WORD_STAGGER_MS}ms`, animationDuration: `${WORD_MS}ms` }}>
            <path fill={wordFill(i)} fillRule="evenodd" d={w.d} />
          </g>
        ))}
      </svg>
    </div>
  );
}
