import { useState } from "react";
import ContactForm from "./components/ContactForm.jsx";
import { admissions, approach, curricula, hero, site } from "./content.js";

const NAV = [
  { href: "#curricula", label: "Curricula" },
  { href: "#approach", label: "Our approach" },
  { href: "#admissions", label: "Admissions" },
  { href: "#contact", label: "Contact" },
];

function Logo({ light = false }) {
  return (
    <a href="#top" className="flex items-center gap-2.5" aria-label={`${site.name} home`}>
      <svg viewBox="0 0 32 32" className="h-9 w-9" aria-hidden="true">
        <rect width="32" height="32" rx="9" className={light ? "fill-white" : "fill-ink"} />
        <path d="M16 24.5s-7-4.3-7-9.2a4 4 0 0 1 7-2.3 4 4 0 0 1 7 2.3c0 4.9-7 9.2-7 9.2Z" className="fill-berry" />
      </svg>
      <span className={`font-display text-xl font-extrabold tracking-tight ${light ? "text-white" : "text-ink"}`}>{site.name}</span>
    </a>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="absolute inset-x-0 top-0 z-20">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo light />
        <nav className="hidden items-center gap-8 md:flex">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="text-[15px] font-medium text-white/80 hover:text-white">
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
            <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3 font-medium text-ink hover:bg-sky">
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
    <section id="top" className="relative overflow-hidden bg-ink pb-24 pt-32 text-white sm:pb-32 sm:pt-40">
      {/* The signature: a single hand-drawn heart line that draws itself once. */}
      <svg
        viewBox="0 0 600 560"
        className="pointer-events-none absolute -right-24 top-16 h-[460px] w-[500px] opacity-90 sm:-right-10 sm:h-[560px] sm:w-[600px] lg:right-[4%]"
        aria-hidden="true"
      >
        <path
          className="heart-draw"
          pathLength="1"
          d="M300 500c-40-34-232-150-236-300C61 100 140 44 214 52c48 5 74 40 86 74 12-34 38-69 86-74 74-8 153 48 150 148-4 150-196 266-236 300Z"
          fill="none"
          stroke="var(--color-berry)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="468" cy="86" r="16" fill="var(--color-sun)" />
      </svg>

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <h1 className="max-w-[13ch] font-display text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-7xl">{hero.title}</h1>
        <p className="mt-7 max-w-[52ch] text-lg leading-relaxed text-white/80 sm:text-xl">{hero.body}</p>
        <div className="mt-10 flex flex-wrap gap-4">
          <a href="#contact" className="rounded-full bg-berry px-7 py-3.5 font-display text-lg font-bold text-white hover:bg-berry-deep">
            {hero.primary}
          </a>
          <a href="#curricula" className="rounded-full px-7 py-3.5 font-display text-lg font-bold text-white ring-2 ring-white/30 hover:ring-white">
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
    <section id="curricula" className="bg-sky py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <h2 className="max-w-[20ch] font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Two curricula, one way of caring.</h2>
        <p className="mt-4 max-w-[60ch] text-lg text-ink-soft">
          Families choose the curriculum that suits their child. Both run from kindergarten through primary school.
        </p>

        <div className="mt-14 grid gap-8 lg:grid-cols-2">
          {curricula.map((c) => (
            <article key={c.name} className="rounded-[2rem] bg-white p-7 sm:p-9">
              <h3 className="font-display text-3xl font-extrabold">{c.name}</h3>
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
                          className={`rounded-xl px-3.5 py-2 text-sm font-semibold ${stage.level === "Kindergarten" ? "bg-sun/25 text-ink" : "bg-ink text-white"}`}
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
          <h2 className="max-w-[14ch] font-display text-4xl font-extrabold tracking-tight sm:text-5xl">What families notice first.</h2>
          <p className="mt-4 max-w-[44ch] text-lg text-ink-soft">What a day at a TheHeartSoul school looks like for your child, and for you.</p>
        </div>
        <dl className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
          {approach.map((a) => (
            <div key={a.title} className="border-l-4 border-berry pl-5">
              <dt className="font-display text-xl font-bold">{a.title}</dt>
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
        <h2 className="max-w-[18ch] font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Joining us takes four steps.</h2>
        <ol className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {admissions.map((step, i) => (
            <li key={step.title}>
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sun font-display text-lg font-extrabold text-ink">{i + 1}</span>
              <h3 className="mt-5 font-display text-xl font-bold">{step.title}</h3>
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
    <section id="contact" className="bg-sky py-20 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <h2 className="max-w-[12ch] font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Talk to our office.</h2>
          <p className="mt-4 max-w-[44ch] text-lg text-ink-soft">
            Ask about admissions, book a visit, or send any other question. Every message goes straight to our school office.
          </p>
          <dl className="mt-10 space-y-5">
            <div>
              <dt className="text-sm font-semibold text-ink-soft">Email</dt>
              <dd>
                <a href={`mailto:${site.email}`} className="font-display text-xl font-bold hover:text-berry-deep">
                  {site.email}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-sm font-semibold text-ink-soft">Phone</dt>
              <dd>
                <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="font-display text-xl font-bold hover:text-berry-deep">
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
    <footer className="bg-ink py-10 text-white/70">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Logo light />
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
