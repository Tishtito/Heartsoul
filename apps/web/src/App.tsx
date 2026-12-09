import { useState } from "react";
import ContactForm from "./components/ContactForm";
import { admissions, approach, curricula, hero, site } from "./content";

const NAV = [
  { href: "#curricula", label: "Curricula" },
  { href: "#approach", label: "Our approach" },
  { href: "#admissions", label: "Admissions" },
  { href: "#contact", label: "Contact" },
];

function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="absolute inset-x-0 top-0 z-20">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <a href="#top" aria-label={`${site.name} home`}>
          <img src="/brand/logo-horizontal-light.svg" alt={site.name} className="h-10 w-auto sm:h-12" />
        </a>
        <nav className="hidden items-center gap-8 md:flex">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="text-[15px] font-medium text-white/80 hover:text-sun">
              {n.label}
            </a>
          ))}
        </nav>
        <button type="button" className="rounded-lg p-2 text-white md:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>
      {open && (
        <nav className="mx-5 rounded-2xl bg-white p-2 shadow-xl md:hidden">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3 font-medium text-ink hover:bg-mist">
              {n.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}

function Hero() {
  return (
    <section id="top" className="relative isolate overflow-hidden bg-ink pb-28 pt-36 text-white sm:pb-36 sm:pt-44">
      {/* Gold ribbons from the logo artwork */}
      <img src="/brand/wave-ribbon.webp" alt="" className="pointer-events-none absolute -top-6 left-0 -z-10 w-full max-w-none opacity-80 sm:-top-16" />
      <img src="/brand/wave-mesh.webp" alt="" className="pointer-events-none absolute -bottom-10 left-0 -z-10 w-full max-w-none opacity-60" />

      {/* The signature: the logo's dancer leaps in once */}
      <img
        src="/brand/mark.svg"
        alt=""
        className="dancer-leap pointer-events-none absolute -right-16 bottom-6 -z-10 h-[78%] w-auto opacity-25 sm:-right-4 sm:opacity-60 lg:right-[6%] lg:opacity-100"
      />

      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <h1 className="max-w-[14ch] font-display text-5xl leading-[1.04] sm:text-7xl">{hero.title}</h1>
        <p className="mt-7 max-w-[50ch] text-lg leading-relaxed text-white/80 sm:text-xl">{hero.body}</p>
        <div className="mt-10 flex flex-wrap gap-4">
          <a href="#contact" className="rounded-full bg-sun px-7 py-3.5 text-lg font-bold text-ink hover:bg-sun-deep">
            {hero.primary}
          </a>
          <a href="#curricula" className="rounded-full px-7 py-3.5 text-lg font-bold text-white ring-2 ring-white/30 hover:ring-sun">
            {hero.secondary}
          </a>
        </div>
      </div>
    </section>
  );
}

/** Each curriculum shown as the steps a child climbs, kindergarten first. */
function Curricula() {
  return (
    <section id="curricula" className="bg-mist py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <h2 className="max-w-[20ch] font-display text-4xl sm:text-5xl">Two curricula, one way of caring.</h2>
        <p className="mt-4 max-w-[60ch] text-lg text-ink-soft">
          Families choose the curriculum that suits their child. Both run from kindergarten through primary school.
        </p>

        <div className="mt-14 grid gap-8 lg:grid-cols-2">
          {curricula.map((c) => (
            <article key={c.name} className="rounded-[2rem] bg-white p-7 sm:p-9">
              <h3 className="font-display text-4xl">{c.name}</h3>
              <p className="font-medium text-ink-soft">{c.full}</p>
              <p className="mt-4 max-w-[48ch] text-ink-soft">{c.summary}</p>

              <div className="mt-8 space-y-6">
                {c.stages.map((stage) => (
                  <div key={stage.level}>
                    <p className="mb-3 text-sm font-semibold text-ink">{stage.level}</p>
                    <ol className="flex flex-wrap items-end gap-2">
                      {stage.grades.map((g, i) => (
                        <li
                          key={g}
                          className={`rounded-xl px-3.5 py-2 text-sm font-semibold ${stage.level === "Kindergarten" ? "bg-sun text-ink" : "bg-ink text-white"}`}
                          style={{ marginBottom: `${i * 3}px` }}
                        >
                          {g}
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Approach() {
  return (
    <section id="approach" className="py-20 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="max-w-[14ch] font-display text-4xl sm:text-5xl">What families notice first.</h2>
          <p className="mt-4 max-w-[44ch] text-lg text-ink-soft">What a day at Heart and Soul looks like for your child, and for you.</p>
        </div>
        <dl className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
          {approach.map((a) => (
            <div key={a.title} className="border-l-4 border-sun pl-5">
              <dt className="text-xl font-bold">{a.title}</dt>
              <dd className="mt-2 leading-relaxed text-ink-soft">{a.body}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Admissions() {
  return (
    <section id="admissions" className="bg-ink py-20 text-white sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <h2 className="max-w-[18ch] font-display text-4xl sm:text-5xl">Joining us takes four steps.</h2>
        <ol className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {admissions.map((step, i) => (
            <li key={step.title}>
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sun text-lg font-bold text-ink">{i + 1}</span>
              <h3 className="mt-5 text-xl font-bold">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-white/75">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section id="contact" className="bg-mist py-20 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <h2 className="max-w-[12ch] font-display text-4xl sm:text-5xl">Talk to our office.</h2>
          <p className="mt-4 max-w-[44ch] text-lg text-ink-soft">
            Ask about admissions, book a visit, or send any other question. Every message goes straight to our office.
          </p>
          <dl className="mt-10 space-y-5">
            <div>
              <dt className="text-sm font-semibold text-ink-soft">Email</dt>
              <dd>
                <a href={`mailto:${site.email}`} className="text-xl font-bold underline decoration-sun decoration-4 underline-offset-4 hover:decoration-ink">
                  {site.email}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-sm font-semibold text-ink-soft">Phone</dt>
              <dd>
                <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="text-xl font-bold hover:underline">
                  {site.phone}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-sm font-semibold text-ink-soft">Office hours</dt>
              <dd className="text-lg">{site.hours}</dd>
            </div>
            <div>
              <dt className="text-sm font-semibold text-ink-soft">Location</dt>
              <dd className="text-lg">{site.location}</dd>
            </div>
          </dl>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-ink py-14 text-white/70">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 sm:flex-row sm:items-end sm:justify-between sm:px-8">
        <div>
          <img src="/brand/logo-light.svg" alt={site.name} className="h-28 w-auto" />
          <p className="mt-4 text-sm tracking-wide text-white/60">{site.tagline}</p>
        </div>
        <p className="text-sm">
          © {new Date().getFullYear()} {site.name}. Website by CodepassTech.
        </p>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Curricula />
        <Approach />
        <Admissions />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
