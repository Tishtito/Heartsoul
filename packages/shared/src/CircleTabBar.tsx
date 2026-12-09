import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "./ui";

/**
 * Phone bottom navigation with a sliding notch, modelled on the iOS "CircleBar" tab bar.
 *
 * One animated value (the active tab's x-centre) drives the SVG notch, the white circle and the accent
 * ring together, so they can't drift apart. It runs on requestAnimationFrame and writes straight to the
 * DOM through refs: switching tabs re-renders this component once, not on every frame.
 */

export interface CircleTabItem {
  key: string;
  /** Accessible name of the tab (always announced, even while its visual label is hidden). */
  label: string;
  /** Shorter text shown under the icon; defaults to `label`. */
  shortLabel?: string;
  /** A 24×24 icon that uses `currentColor`. */
  icon: ReactNode;
  /** Colour of the ring around the circle while this tab is active. Defaults to the theme gold. */
  accentColor?: string;
}

export interface CircleTabBarProps {
  items: CircleTabItem[];
  /** Key of the active tab; `null` when the current page belongs to no tab. */
  activeKey: string | null;
  onChange: (key: string) => void;
  className?: string;
  /** Accessible name of the tab list. */
  label?: string;
}

/* Geometry, in px. The circle's centre sits on the bar's top edge. */
const BAR_HEIGHT = 64;
const CIRCLE = 54;
const RING = CIRCLE + 10;
/** Half the notch's width at the top edge: circle radius + 16px shoulder. */
const NOTCH_HALF = CIRCLE / 2 + 16;
/** Depth of the dip: circle radius + 6px gap. */
const NOTCH_DEPTH = CIRCLE / 2 + 6;

/* Spring: slight overshoot, settles in roughly 450ms. */
const STIFFNESS = 220;
const DAMPING = 22;
const SLIDE_MS = 450;

/** The bar outline with a U-shaped cut-out centred on `x`, as one path. */
function barPath(width: number, x: number | null): string {
  if (x === null) return `M0 0H${width}V${BAR_HEIGHT}H0Z`;
  const l = x - NOTCH_HALF;
  const r = x + NOTCH_HALF;
  return [
    `M0 0H${l}`,
    // Left shoulder leaves the edge flat, then curves down to the bottom of the dip.
    `C${x - 31} 0 ${x - 33} ${NOTCH_DEPTH} ${x} ${NOTCH_DEPTH}`,
    `C${x + 33} ${NOTCH_DEPTH} ${x + 31} 0 ${r} 0`,
    `H${width}V${BAR_HEIGHT}H0Z`,
  ].join("");
}

function usePrefersReducedMotion(): boolean {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setReduced(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

export function CircleTabBar({ items, activeKey, onChange, className, label = "Main navigation" }: CircleTabBarProps) {
  const reduced = usePrefersReducedMotion();
  const activeIndex = items.findIndex((i) => i.key === activeKey);
  const active = activeIndex >= 0 ? items[activeIndex] : null;

  const barRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const circleRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Animation state lives in a ref so frames never trigger React renders.
  const anim = useRef({ x: 0, v: 0, target: 0, width: 0, frame: 0, last: 0, ready: false });
  // Latest active index for callbacks that outlive a render (resize observer, animation frames).
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  // The circle icon only "pops" after a real tab change, not on first paint.
  const [popKey, setPopKey] = useState(0);
  const previousKey = useRef(activeKey);

  const centreOf = useCallback((index: number, width: number) => ((index + 0.5) * width) / items.length, [items.length]);

  /** Write the current x to the notch, circle and ring. */
  const paint = useCallback(() => {
    const a = anim.current;
    const hasActive = activeIndexRef.current >= 0;
    pathRef.current?.setAttribute("d", barPath(a.width, hasActive && a.ready ? a.x : null));
    if (circleRef.current) circleRef.current.style.transform = `translate3d(${a.x - CIRCLE / 2}px, ${-CIRCLE / 2}px, 0)`;
    if (ringRef.current) ringRef.current.style.transform = `translate3d(${a.x - RING / 2}px, ${-RING / 2}px, 0)`;
  }, []);

  const stop = () => {
    cancelAnimationFrame(anim.current.frame);
    anim.current.frame = 0;
  };

  const step = useCallback(
    (now: number) => {
      const a = anim.current;
      // Clamp the time step so a backgrounded tab doesn't make the spring explode.
      const dt = Math.min((now - (a.last || now)) / 1000 || 1 / 60, 1 / 30);
      a.last = now;
      const accel = -STIFFNESS * (a.x - a.target) - DAMPING * a.v;
      a.v += accel * dt;
      a.x += a.v * dt;
      if (Math.abs(a.x - a.target) < 0.25 && Math.abs(a.v) < 4) {
        a.x = a.target;
        a.v = 0;
        paint();
        a.frame = 0;
        return;
      }
      paint();
      a.frame = requestAnimationFrame(step);
    },
    [paint],
  );

  // Measure the bar and keep tab centres right on resize / rotation (snap, no animation).
  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) return undefined;
    const measure = () => {
      const a = anim.current;
      a.width = el.clientWidth;
      const index = activeIndexRef.current;
      if (index >= 0) {
        stop();
        a.x = a.target = centreOf(index, a.width);
        a.v = 0;
      }
      a.ready = a.width > 0;
      paint();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [centreOf, paint]);

  // Move to the new tab: spring from wherever we are now (retargets smoothly mid-flight).
  useEffect(() => {
    const a = anim.current;
    if (activeIndex < 0 || !a.ready) {
      paint();
      return;
    }
    const target = centreOf(activeIndex, a.width);
    const changed = previousKey.current !== activeKey;
    previousKey.current = activeKey;
    a.target = target;

    if (!changed) {
      a.x = target;
      paint();
      return;
    }
    setPopKey((k) => k + 1);

    if (reduced) {
      // Cross-fade instead of sliding.
      stop();
      const fade = [circleRef.current, ringRef.current];
      fade.forEach((el) => el && ((el.style.transition = "none"), (el.style.opacity = "0")));
      a.x = target;
      a.v = 0;
      paint();
      requestAnimationFrame(() =>
        fade.forEach((el) => el && ((el.style.transition = "opacity 150ms ease-out, background-color 150ms"), (el.style.opacity = "1"))),
      );
      return;
    }

    if (!a.frame) {
      a.last = 0;
      a.frame = requestAnimationFrame(step);
    }
  }, [activeIndex, activeKey, centreOf, paint, reduced, step]);

  useEffect(() => () => cancelAnimationFrame(anim.current.frame), []);

  const select = (index: number, focus = false) => {
    const item = items[index];
    if (!item) return;
    if (focus) tabRefs.current[index]?.focus();
    if (item.key !== activeKey) onChange(item.key);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = activeIndex >= 0 ? activeIndex : 0;
    const next =
      e.key === "ArrowRight" ? (from + 1) % items.length
      : e.key === "ArrowLeft" ? (from - 1 + items.length) % items.length
      : e.key === "Home" ? 0
      : e.key === "End" ? items.length - 1
      : -1;
    if (next < 0) return;
    e.preventDefault();
    select(next, true);
  };

  const slideMs = reduced ? 150 : SLIDE_MS;
  const showCircle = Boolean(active);

  return (
    <nav className={cx("fixed inset-x-0 bottom-0 z-40 select-none", className)}>
      <div ref={barRef} className="relative" style={{ height: BAR_HEIGHT }}>
        {/* Accent ring: sits behind the bar, so it shows through the notch around the circle. */}
        <div
          ref={ringRef}
          aria-hidden="true"
          className="absolute left-0 top-0 rounded-full will-change-transform"
          style={{
            width: RING,
            height: RING,
            backgroundColor: active?.accentColor ?? "var(--primary)",
            transition: `background-color ${slideMs}ms ease-out, opacity 150ms`,
            opacity: showCircle ? 1 : 0,
          }}
        />

        {/* The bar: one path, with the notch cut out of it. */}
        <svg
          aria-hidden="true"
          className="absolute inset-0 h-full w-full overflow-visible drop-shadow-[0_-2px_10px_rgb(0_0_0/0.06)] dark:drop-shadow-[0_-2px_12px_rgb(0_0_0/0.5)]"
          preserveAspectRatio="none"
        >
          <path ref={pathRef} fill="var(--surface)" />
        </svg>

        {/* White circle holding the active icon. */}
        <div
          ref={circleRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 flex items-center justify-center rounded-full bg-surface-elevated text-fg shadow-[0_4px_14px_rgb(0_0_0/0.12)] will-change-transform dark:shadow-[0_4px_14px_rgb(0_0_0/0.5)]"
          style={{ width: CIRCLE, height: CIRCLE, opacity: showCircle ? 1 : 0, transition: "opacity 150ms" }}
        >
          {active && (
            <span
              key={popKey}
              className={cx("flex h-6 w-6 items-center justify-center [&>svg]:h-6 [&>svg]:w-6", popKey > 0 && !reduced && "animate-[cb-pop_450ms_ease-out_both]")}
            >
              {active.icon}
            </span>
          )}
        </div>

        {/* Tabs: whole cell is the tap target. */}
        <div role="tablist" aria-label={label} aria-orientation="horizontal" className="absolute inset-0 flex" onKeyDown={onKeyDown}>
          {items.map((item, i) => {
            const on = i === activeIndex;
            return (
              <button
                key={item.key}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                aria-selected={on}
                aria-label={item.label}
                tabIndex={on || (activeIndex < 0 && i === 0) ? 0 : -1}
                onClick={() => select(i)}
                className="group relative flex min-h-12 min-w-12 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-fg-muted outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus"
              >
                <span
                  aria-hidden="true"
                  className={cx(
                    "flex h-6 w-6 items-center justify-center transition-[opacity,transform] ease-out [&>svg]:h-6 [&>svg]:w-6",
                    on ? "scale-60 opacity-0 duration-150" : "scale-100 opacity-100 duration-300 motion-reduce:duration-150",
                  )}
                  // The slot the circle just left fills back in a beat after the slide starts.
                  style={{ transitionDelay: on || reduced ? "0ms" : "100ms" }}
                >
                  {item.icon}
                </span>
                <span
                  aria-hidden="true"
                  className={cx(
                    "max-w-full truncate px-1 text-[11px] font-medium leading-none transition-opacity ease-out",
                    on ? "opacity-0 duration-150" : "opacity-100 duration-300 motion-reduce:duration-150",
                  )}
                  style={{ transitionDelay: on || reduced ? "0ms" : "100ms" }}
                >
                  {item.shortLabel ?? item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      {/* Fills the iPhone home-indicator area with the bar colour. */}
      <div aria-hidden="true" className="bg-surface" style={{ height: "env(safe-area-inset-bottom)" }} />
    </nav>
  );
}
