import ContactCta from "../components/ContactCta";
import PageHeader from "../components/PageHeader";
import Paragraphs from "../components/Paragraphs";
import { usePageTitle } from "../usePageTitle";
import { useSiteContent } from "../useSiteContent";

export default function TestimonialsPage() {
  usePageTitle("Testimonials");
  const { testimonials } = useSiteContent().content;

  return (
    <>
      <PageHeader eyebrow="Testimonials" title={testimonials.title} intro={testimonials.intro} />

      <section className="bg-mist py-20 sm:py-28">
        <div className="mx-auto max-w-4xl space-y-6 px-5 sm:px-8">
          {testimonials.items.map((t, i) => (
            <figure key={i} className="rounded-[1.75rem] bg-white p-7 sm:p-12">
              <span className="block h-1.5 w-10 rounded-full bg-sun" aria-hidden="true" />
              <blockquote className="mt-8">
                <Paragraphs text={t.quote} className="text-lg leading-relaxed text-ink-soft [&>p:first-child]:text-ink sm:[&>p:first-child]:text-xl" />
              </blockquote>
              <figcaption className="mt-8 border-t border-ink/10 pt-6">
                <p className="text-xl font-bold">{t.name}</p>
                <p className="mt-1 text-ink-soft">
                  {t.role}, {t.organisation}
                </p>
              </figcaption>
            </figure>
          ))}
          {testimonials.items.length === 0 && <p className="text-lg text-ink-soft">Testimonials coming soon.</p>}
        </div>
      </section>

      <ContactCta />
    </>
  );
}
