import ContactCta from "../components/ContactCta";
import PageHeader from "../components/PageHeader";
import { usePageTitle } from "../usePageTitle";
import { useSiteContent } from "../useSiteContent";

export default function ServicesPage() {
  usePageTitle("Services");
  const { services } = useSiteContent().content;

  return (
    <>
      <PageHeader eyebrow="Services" title={services.title} intro={services.intro} />

      <section className="bg-mist py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.items.map((item, i) => (
              <li key={i} className="flex flex-col rounded-[1.75rem] bg-white p-7 transition-shadow hover:shadow-xl hover:shadow-ink/5 sm:p-8">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sun font-display text-xl text-ink" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h2 className="mt-6 text-xl font-bold">{item.title}</h2>
                <p className="mt-2 leading-relaxed text-ink-soft">{item.body}</p>
              </li>
            ))}
          </ol>
          {services.items.length === 0 && <p className="text-lg text-ink-soft">More details coming soon.</p>}
        </div>
      </section>

      <ContactCta />
    </>
  );
}
