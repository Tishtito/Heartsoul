import { Link } from "react-router";
import ContactCta from "../components/ContactCta";
import HeroSlideshow from "../components/HeroSlideshow";
import Paragraphs from "../components/Paragraphs";
import { usePageTitle } from "../usePageTitle";
import { useSiteContent } from "../useSiteContent";

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export default function HomePage() {
  usePageTitle();
  const { content } = useSiteContent();
  const { home, services, about, testimonials } = content;
  const featured = testimonials.items[0];

  const teasers = [
    { to: "/services", label: "Services", title: services.title, body: services.intro, dark: true },
    { to: "/about", label: "About", title: about.title, body: about.intro, dark: false },
  ];

  return (
    <>
      <HeroSlideshow />

      {/* Introduction */}
      <section className="py-20 sm:py-28">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 sm:px-8 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
          <h2 className="max-w-[16ch] font-display text-4xl leading-tight [text-wrap:balance] sm:text-5xl">{home.intro_title}</h2>
          <Paragraphs text={home.intro_body} className="text-lg leading-relaxed text-ink-soft sm:text-xl" />
        </div>
      </section>

      {/* Highlights */}
      {home.highlights.length > 0 && (
        <section className="bg-mist py-20 sm:py-28">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <h2 className="max-w-[20ch] font-display text-4xl sm:text-5xl">{home.highlights_title}</h2>
            <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 sm:mt-14">
              {home.highlights.map((h, i) => (
                <li key={i} className="rounded-[1.75rem] bg-white p-7 sm:p-8">
                  <span className="block h-1.5 w-10 rounded-full bg-sun" aria-hidden="true" />
                  <h3 className="mt-6 text-xl font-bold">{h.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-soft">{h.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Featured testimonial: the first one */}
      {featured && (
        <section className="py-20 sm:py-28">
          <figure className="mx-auto max-w-4xl px-5 text-center sm:px-8">
            <span className="mx-auto block h-1.5 w-10 rounded-full bg-sun" aria-hidden="true" />
            <blockquote className="mt-8 font-display text-3xl leading-snug [text-wrap:balance] sm:text-4xl">“{featured.excerpt}”</blockquote>
            <figcaption className="mt-8">
              <p className="text-lg font-bold">{featured.name}</p>
              <p className="text-ink-soft">
                {featured.role}, {featured.organisation}
              </p>
            </figcaption>
            <Link to="/testimonials" className="group mt-8 inline-flex items-center gap-2 font-bold">
              {testimonials.title} <Arrow />
            </Link>
          </figure>
        </section>
      )}

      {/* Where to go next */}
      <section className={featured ? "pb-20 sm:pb-28" : "py-20 sm:py-28"}>
        <div className="mx-auto grid max-w-6xl gap-5 px-5 sm:px-8 md:grid-cols-2">
          {teasers.map((t) => (
            <Link
              key={t.to}
              to={t.to}
              className={`group relative isolate flex min-h-[18rem] flex-col justify-between overflow-hidden rounded-[2rem] p-8 transition-transform hover:-translate-y-1 sm:p-10 ${
                t.dark ? "bg-ink text-white" : "bg-mist text-ink"
              }`}
            >
              {t.dark && (
                <img src="/brand/wave-ribbon.webp" alt="" className="pointer-events-none absolute -right-24 -top-10 -z-10 w-[42rem] max-w-none opacity-50" />
              )}
              <p className={`text-xs font-bold uppercase tracking-[0.2em] ${t.dark ? "text-sun" : "text-gold"}`}>{t.label}</p>
              <div className="mt-10">
                <h2 className="font-display text-4xl">{t.title}</h2>
                <p className={`mt-3 line-clamp-3 max-w-[44ch] leading-relaxed ${t.dark ? "text-white/75" : "text-ink-soft"}`}>{t.body}</p>
                <span className={`mt-6 inline-flex items-center gap-2 font-bold ${t.dark ? "text-sun" : "text-ink"}`}>
                  Read more <Arrow />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <ContactCta />
    </>
  );
}
