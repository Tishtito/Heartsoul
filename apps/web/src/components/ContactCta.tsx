import { Link } from "react-router";
import { useSiteContent } from "../useSiteContent";

/** Yellow band inviting people to get in touch. */
export default function ContactCta() {
  const { content } = useSiteContent();
  const { site, home, contact } = content;
  return (
    <section className="relative isolate overflow-hidden bg-sun">
      <img
        src="/brand/mark.svg"
        alt=""
        className="pointer-events-none absolute -right-10 -top-6 -z-10 h-[140%] w-auto opacity-[0.12] mix-blend-multiply [filter:grayscale(1)] sm:right-[4%]"
      />
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-16 sm:px-8 sm:py-20 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="max-w-[20ch] font-display text-4xl leading-tight text-ink sm:text-5xl">{contact.title}</h2>
          <p className="mt-3 max-w-[48ch] text-lg text-ink/75">{site.tagline}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/contact" className="rounded-full bg-ink px-7 py-3.5 text-lg font-bold text-white transition-colors hover:bg-ink/85">
            {home.hero_primary_label}
          </Link>
          <a
            href={`tel:${site.phone.replace(/\s/g, "")}`}
            className="rounded-full px-7 py-3.5 text-lg font-bold text-ink ring-2 ring-ink/25 transition hover:ring-ink"
          >
            {site.phone}
          </a>
        </div>
      </div>
    </section>
  );
}
