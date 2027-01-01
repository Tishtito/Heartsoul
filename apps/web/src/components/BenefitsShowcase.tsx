import { useCallback, useEffect, useRef, useState } from "react";
import type { Item } from "../content";
import { useMediaQuery, usePrefersReducedMotion } from "../useMediaQuery";
import DancerCanvas from "./DancerCanvas";

/** Scroll distance per benefit, as a share of the screen height. */
const STEP = 0.8;
/** Longer texts would not fit beside the dancer, so they get the plain list. */
const MAX_BODY = 200;
const MAX_TITLE = 70;
const MAX_ITEM_TITLE = 45;
/** While a benefit shows, the dancer looks slightly towards its side. */
const LEAN = 0.45;

const number = (i: number) => String(i + 1).padStart(2, "0");

/** The gold ribbons from the hero. */
function Ribbons() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <img src="/brand/wave-ribbon.webp" alt="" loading="lazy" className="absolute -top-6 left-1/2 w-full min-w-[60rem] max-w-none -translate-x-1/2 opacity-45 sm:-top-16" />
      <img src="/brand/wave-mesh.webp" alt="" loading="lazy" className="absolute -bottom-10 left-1/2 w-full min-w-[60rem] max-w-none -translate-x-1/2 opacity-25" />
    </div>
  );
}

/** Black and gold "key benefits": a gold dancer turns with the scroll while the benefits take turns beside them. */
export default function BenefitsShowcase({ title, items }: { title: string; items: Item[] }) {
  const reducedMotion = usePrefersReducedMotion();
  const tooShort = useMediaQuery("(max-height: 559px)");
  if (items.length === 0) return null;
  const tooLong = title.length > MAX_TITLE || items.some((item) => item.body.length > MAX_BODY || item.title.length > MAX_ITEM_TITLE);
  return reducedMotion || tooShort || tooLong ? <BenefitsList title={title} items={items} /> : <PinnedBenefits title={title} items={items} />;
}

function PinnedBenefits({ title, items }: { title: string; items: Item[] }) {
  const count = items.length;
  const wrapper = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  /** Scroll position in benefits: 0 is the middle of the first one's turn, 1 the middle of the second's, and so on. */
  const position = useCallback(() => {
    const rect = wrapper.current?.getBoundingClientRect();
    if (!rect) return 0;
    const range = rect.height - window.innerHeight;
    return range > 0 ? (-rect.top / range) * count - 0.5 : 0;
  }, [count]);

  useEffect(() => {
    const update = () => setActive(Math.min(count - 1, Math.max(0, Math.round(position()))));
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [count, position]);

  /** One full turn per benefit. */
  const getAngle = useCallback(() => {
    const p = position();
    return p * Math.PI * 2 + LEAN * Math.cos(p * Math.PI);
  }, [position]);

  return (
    <section ref={wrapper} className="relative bg-ink text-white" style={{ height: `${(1 + count * STEP) * 100}svh` }}>
      <div className="sticky top-0 isolate h-svh overflow-hidden">
        <Ribbons />
        <div className="relative mx-auto flex h-full max-w-6xl flex-col px-5 pb-16 pt-10 sm:px-8 sm:pt-14">
          <h2 className="relative z-10 text-center font-display text-3xl leading-tight [text-wrap:balance] sm:text-5xl">{title}</h2>

          <DancerCanvas getAngle={getAngle} className="mt-4 min-h-0 flex-1" />

          {/* Under the dancer on small screens; on each side of them from lg up. */}
          <ol className="relative h-52 shrink-0 sm:h-48 lg:absolute lg:inset-x-8 lg:inset-y-0 lg:h-auto">
            {items.map((item, i) => {
              const right = i % 2 === 0;
              const shown = i === active;
              return (
                <li
                  key={i}
                  className={`absolute inset-x-0 top-0 mx-auto max-w-md text-center transition-[opacity,translate] duration-500 ease-out lg:inset-x-auto lg:top-1/2 lg:mx-0 lg:w-[32%] lg:-translate-y-1/2 lg:text-left ${
                    right ? "lg:right-0" : "lg:left-0"
                  } ${shown ? "translate-x-0 opacity-100" : `pointer-events-none opacity-0 ${right ? "translate-x-12" : "-translate-x-12"}`}`}
                >
                  <span className="font-display text-2xl text-sun lg:text-5xl" aria-hidden="true">
                    {number(i)}
                  </span>
                  <h3 className="mt-1 font-display text-2xl leading-tight lg:mt-4 lg:text-4xl">{item.title}</h3>
                  <p className="mt-2 leading-relaxed text-white/80 lg:mt-4 lg:text-lg">{item.body}</p>
                </li>
              );
            })}
          </ol>

          <div className="absolute inset-x-0 bottom-7 flex justify-center gap-2" aria-hidden="true">
            {items.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all duration-500 ${i === active ? "w-8 bg-sun" : "w-3 bg-white/35"}`} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const still = () => LEAN;

/** Everything at once, with a still dancer: for reduced motion, very short screens and long texts. */
function BenefitsList({ title, items }: { title: string; items: Item[] }) {
  return (
    <section className="relative isolate bg-ink py-20 text-white sm:py-28">
      <Ribbons />
      <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <div>
          <h2 className="font-display text-4xl sm:text-5xl">{title}</h2>
          <DancerCanvas getAngle={still} className="mt-8 h-[26rem]" />
        </div>
        <ol className="grid content-start gap-x-10 gap-y-10 sm:grid-cols-2">
          {items.map((item, i) => (
            <li key={i}>
              <span className="font-display text-3xl text-sun" aria-hidden="true">
                {number(i)}
              </span>
              <h3 className="mt-2 text-xl font-bold">{item.title}</h3>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-white/80">{item.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
