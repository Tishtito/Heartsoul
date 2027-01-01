import ContactCta from "../components/ContactCta";
import PageHeader from "../components/PageHeader";
import Paragraphs from "../components/Paragraphs";
import { usePageTitle } from "../usePageTitle";
import { useSiteContent } from "../useSiteContent";

export default function AboutPage() {
  usePageTitle("About");
  const { about, site } = useSiteContent().content;

  return (
    <>
      <PageHeader eyebrow="About" title={about.title} intro={about.intro} />

      {/* Story */}
      <section className="py-20 sm:py-28">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
          <div>
            <h2 className="font-display text-4xl sm:text-5xl">{about.story_title}</h2>
            <img src="/brand/mark.svg" alt="" className="mt-10 hidden h-56 w-auto lg:block" />
          </div>
          <div>
            <Paragraphs text={about.story_body} className="text-lg leading-relaxed text-ink-soft sm:text-xl [&>p:first-child]:text-ink" />
            <p className="mt-10 border-t border-ink/10 pt-6 font-display text-2xl">{site.tagline}</p>
          </div>
        </div>
      </section>

      {/* Values */}
      {about.values.length > 0 && (
        <section className="bg-mist py-20 sm:py-28">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
            <h2 className="max-w-[14ch] font-display text-4xl sm:text-5xl">{about.values_title}</h2>
            <dl className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
              {about.values.map((v, i) => (
                <div key={i} className="border-l-4 border-sun pl-5">
                  <dt className="text-xl font-bold">{v.title}</dt>
                  <dd className="mt-2 leading-relaxed text-ink-soft">{v.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      {/* Partner schools */}
      {about.partners.length > 0 && (
        <section className="py-20 sm:py-28">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <h2 className="max-w-[20ch] font-display text-4xl sm:text-5xl">{about.partners_title}</h2>
            <ul className="mt-12 grid gap-x-10 sm:mt-14 sm:grid-cols-2">
              {about.partners.map((p, i) => (
                <li key={i} className="border-t border-ink/10 py-5">
                  <h3 className="text-xl font-bold">{p.title}</h3>
                  <p className="mt-1 leading-relaxed text-ink-soft">{p.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Competitions */}
      {about.competitions.length > 0 && (
        <section className="bg-ink py-20 text-white sm:py-28">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
            <h2 className="max-w-[14ch] font-display text-4xl sm:text-5xl">{about.competitions_title}</h2>
            <dl>
              {about.competitions.map((c, i) => (
                <div key={i} className="grid gap-1 border-t border-white/15 py-6 sm:grid-cols-[12rem_1fr] sm:gap-6">
                  <dt className="font-display text-2xl text-sun">{c.title}</dt>
                  <dd className="text-lg leading-relaxed text-white/80">{c.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      <ContactCta />
    </>
  );
}
