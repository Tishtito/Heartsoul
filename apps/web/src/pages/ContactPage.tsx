import ContactForm from "../components/ContactForm";
import PageHeader from "../components/PageHeader";
import { usePageTitle } from "../usePageTitle";
import { useSiteContent } from "../useSiteContent";

export default function ContactPage() {
  usePageTitle("Contact");
  const { contact, site } = useSiteContent().content;

  const details = [
    { label: "Email", value: site.email, href: `mailto:${site.email}` },
    { label: "Phone", value: site.phone, href: `tel:${site.phone.replace(/\s/g, "")}` },
    { label: "Location", value: site.location },
    { label: "Office hours", value: site.hours },
  ];

  return (
    <>
      <PageHeader eyebrow="Contact" title={contact.title} intro={contact.intro} />

      <section className="bg-mist py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl">Reach us directly</h2>
            <dl className="mt-8 space-y-6">
              {details.map((d) => (
                <div key={d.label} className="border-l-4 border-sun pl-5">
                  <dt className="text-sm font-semibold text-ink-soft">{d.label}</dt>
                  <dd className="mt-0.5">
                    {d.href ? (
                      <a href={d.href} className="break-words text-xl font-bold underline decoration-sun decoration-4 underline-offset-4 hover:decoration-ink">
                        {d.value}
                      </a>
                    ) : (
                      <span className="text-lg">{d.value}</span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <ContactForm />
        </div>
      </section>
    </>
  );
}
