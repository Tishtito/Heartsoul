import { useEffect, useState, type FocusEvent } from "react";
import { Link } from "react-router";
import { useSiteContent } from "../useSiteContent";
import { useSplashShowing } from "./Splash";

function usePrefersReducedMotion(): boolean {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(() => typeof window !== "undefined" && window.matchMedia?.(query).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return;
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

function usePageVisible(): boolean {
  const [visible, setVisible] = useState(() => typeof document === "undefined" || !document.hidden);
  useEffect(() => {
    const onChange = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return visible;
}

/** Slide 0: the brand artwork (gold ribbons and the leaping dancer from the logo). Always first. */
function ArtworkSlide() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-ink">
      <img
        src="/brand/wave-ribbon.webp"
        alt=""
        className="pointer-events-none absolute -top-6 left-1/2 w-full min-w-[60rem] max-w-none -translate-x-1/2 opacity-80 sm:-top-16"
      />
      <img
        src="/brand/wave-mesh.webp"
        alt=""
        className="pointer-events-none absolute -bottom-10 left-1/2 w-full min-w-[60rem] max-w-none -translate-x-1/2 opacity-60"
      />
      <img
        src="/brand/mark.svg"
        alt=""
        className="dancer-leap pointer-events-none absolute -right-24 bottom-[4%] h-[62%] w-auto opacity-40 sm:-right-4 sm:h-[70%] sm:opacity-50 lg:right-[6%] lg:h-[78%] lg:opacity-100"
      />
    </div>
  );
}

export default function HeroSlideshow() {
  const { content } = useSiteContent();
  const { home, site, slides } = content;
  const reducedMotion = usePrefersReducedMotion();
  const pageVisible = usePageVisible();
  const splashShowing = useSplashShowing();

  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  /** Photo slides (by id) that have been mounted, so their image has started loading. */
  const [mounted, setMounted] = useState<Set<number>>(() => new Set());
  const [failed, setFailed] = useState<Set<number>>(() => new Set());

  const photos = slides.filter((s) => !failed.has(s.id));
  const count = photos.length + 1;
  const current = index < count ? index : 0;
  const next = (current + 1) % count;
  const seconds = site.slide_seconds;
  const paused = hovered || focused || !pageVisible || splashShowing;
  const autoplay = count > 1 && !reducedMotion;

  // Mount the current and the next photo, so the next image is preloaded before it fades in.
  useEffect(() => {
    const want = [current, next].filter((i) => i > 0).map((i) => photos[i - 1].id);
    setMounted((prev) => (want.every((id) => prev.has(id)) ? prev : new Set([...prev, ...want])));
  }, [current, next, photos]);

  useEffect(() => {
    if (!autoplay || paused) return;
    const timer = window.setTimeout(() => setIndex(next), seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [autoplay, paused, next, current, seconds]);

  const onBlur = (e: FocusEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Introduction"
      className="relative isolate h-[100svh] min-h-[560px] overflow-hidden bg-ink text-white"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={onBlur}
    >
      {/* Slides, stacked and cross-faded */}
      <div className="absolute inset-0 -z-10" aria-live="off">
        <div
          aria-hidden={current !== 0}
          className="absolute inset-0 transition-opacity duration-1000 ease-in-out"
          style={{ opacity: current === 0 ? 1 : 0 }}
        >
          <ArtworkSlide />
        </div>

        {photos.map((slide, i) => {
          const active = current === i + 1;
          return (
            <figure
              key={slide.id}
              aria-roledescription="slide"
              aria-label={`${i + 2} of ${count}`}
              aria-hidden={!active}
              className="absolute inset-0 m-0 overflow-hidden transition-opacity duration-1000 ease-in-out"
              style={{ opacity: active ? 1 : 0 }}
            >
              {mounted.has(slide.id) && (
                <img
                  src={slide.image_url}
                  alt={slide.caption ?? ""}
                  decoding="async"
                  onError={() => setFailed((prev) => new Set(prev).add(slide.id))}
                  className="h-full w-full object-cover object-center will-change-transform"
                  style={
                    reducedMotion
                      ? undefined
                      : {
                          // Slow Ken Burns zoom while showing; reset only after the slide has faded out.
                          transform: active ? "scale(1.08)" : "scale(1)",
                          transition: active ? `transform ${seconds + 1.5}s linear` : "transform 0s linear 1s",
                        }
                  }
                />
              )}
              {/* Contrast for the headline and the caption */}
              <div className="absolute inset-0 bg-gradient-to-r from-ink/80 via-ink/45 to-ink/10" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-ink/50" />
              {slide.caption && (
                <figcaption className="absolute bottom-6 right-5 max-w-[60%] text-right text-xs font-medium text-white/75 sm:bottom-8 sm:right-8 sm:text-sm">
                  {slide.caption}
                </figcaption>
              )}
            </figure>
          );
        })}
      </div>

      {/* Fixed text above the slides */}
      <div className="mx-auto flex h-full max-w-6xl flex-col justify-center px-5 pb-20 pt-28 sm:px-8 sm:pt-32">
        <h1 className="max-w-[14ch] font-display text-[2.75rem] leading-[1.04] [text-wrap:balance] sm:text-7xl">{home.hero_title}</h1>
        <p className="mt-6 max-w-[50ch] text-lg leading-relaxed text-white/85 sm:mt-7 sm:text-xl">{home.hero_body}</p>
        <div className="mt-9 flex flex-wrap gap-3 sm:mt-10 sm:gap-4">
          <Link to="/contact" className="rounded-full bg-sun px-7 py-3.5 text-lg font-bold text-ink transition-colors hover:bg-sun-deep">
            {home.hero_primary_label}
          </Link>
          <Link
            to="/services"
            className="rounded-full px-7 py-3.5 text-lg font-bold text-white ring-2 ring-white/40 backdrop-blur-sm transition hover:ring-sun"
          >
            {home.hero_secondary_label}
          </Link>
        </div>
      </div>

      {count > 1 && (
        <div className="absolute inset-x-0 bottom-6 sm:bottom-8">
          <div className="mx-auto flex max-w-6xl gap-2 px-5 sm:px-8">
            {Array.from({ length: count }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show slide ${i + 1}`}
                aria-current={i === current ? "true" : undefined}
                className="group flex h-6 items-center"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all duration-500 ${
                    i === current ? "w-8 bg-sun" : "w-3 bg-white/45 group-hover:bg-white/80"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
