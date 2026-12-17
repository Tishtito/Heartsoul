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

      <ContactCta />
    </>
  );
}
