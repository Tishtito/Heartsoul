import type { ReactNode } from "react";

/** The dark band at the top of every page except Home. */
export default function PageHeader({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: string; children?: ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden bg-ink text-white">
      <img
        src="/brand/wave-mesh.webp"
        alt=""
        className="pointer-events-none absolute -bottom-24 left-1/2 -z-10 w-full min-w-[60rem] max-w-none -translate-x-1/2 opacity-35"
      />
      <div className="mx-auto max-w-6xl px-5 pb-16 pt-14 sm:px-8 sm:pb-24 sm:pt-20">
        {eyebrow && <p className="text-xs font-bold uppercase tracking-[0.2em] text-sun">{eyebrow}</p>}
        <h1 className="mt-3 max-w-[18ch] font-display text-[2.75rem] leading-[1.05] [text-wrap:balance] sm:text-6xl">{title}</h1>
        {intro && <p className="mt-5 max-w-[56ch] text-lg leading-relaxed text-white/80 sm:text-xl">{intro}</p>}
        {children}
      </div>
    </section>
  );
}
