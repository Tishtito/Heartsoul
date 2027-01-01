/** One form per website section. Each saves the whole section with `PUT /website/{key}`. */
import type { ReactNode } from "react";
import { Input } from "@heartsoul/shared";
import { ItemListEditor, LIMITS, PARAGRAPH_HINT, SectionForm, StringListEditor, TestimonialListEditor, TextField, useSectionForm, type SectionFormProps } from "./fields";

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-t border-line pt-5 first:border-t-0 first:pt-0">
      {/* The legend floats so it sits inside the border; clear it, or flex rows below shrink beside it. */}
      <legend className="float-left mb-1 w-full text-xs font-semibold uppercase tracking-wide text-fg-muted">{title}</legend>
      <div className="clear-both space-y-4 pt-3">{children}</div>
    </fieldset>
  );
}

export function HomeForm(props: SectionFormProps<"home">) {
  const s = useSectionForm("home", props);
  const { form, set, fe } = s;
  return (
    <SectionForm id="website-home" title="Home page" description="The first page visitors see, under the slideshow." {...s} onSubmit={s.submit}>
      <Group title="Over the slideshow">
        <TextField label="Headline" value={form.hero_title} onChange={(v) => set("hero_title", v)} max={LIMITS.short} error={fe("hero_title")} hint="Big text shown over the photos." />
        <TextField label="Text under the headline" value={form.hero_body} onChange={(v) => set("hero_body", v)} max={LIMITS.long} rows={3} hint="Keep it to a sentence or two." error={fe("hero_body")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Main button" value={form.hero_primary_label} onChange={(v) => set("hero_primary_label", v)} max={LIMITS.short} hint="Opens the Contact page." error={fe("hero_primary_label")} />
          <TextField label="Second button" value={form.hero_secondary_label} onChange={(v) => set("hero_secondary_label", v)} max={LIMITS.short} hint="Opens the Services page." error={fe("hero_secondary_label")} />
        </div>
      </Group>
      <Group title="Introduction">
        <TextField label="Heading" value={form.intro_title} onChange={(v) => set("intro_title", v)} max={LIMITS.short} error={fe("intro_title")} />
        <TextField label="Text" value={form.intro_body} onChange={(v) => set("intro_body", v)} max={LIMITS.long} rows={6} hint={PARAGRAPH_HINT} error={fe("intro_body")} />
      </Group>
      <Group title="Highlights">
        <TextField label="Heading" value={form.highlights_title} onChange={(v) => set("highlights_title", v)} max={LIMITS.short} error={fe("highlights_title")} />
        <ItemListEditor
          label="Highlight cards"
          description="Short points shown side by side."
          noun="highlight"
          items={form.highlights}
          onChange={(v) => set("highlights", v)}
          max={LIMITS.highlights}
          path="highlights"
          fe={fe}
          onReorder={s.clearErrors}
        />
      </Group>
    </SectionForm>
  );
}

export function ServicesForm(props: SectionFormProps<"services">) {
  const s = useSectionForm("services", props);
  const { form, set, fe } = s;
  return (
    <SectionForm id="website-services" title="Services page" description="What the company offers, one card per service." {...s} onSubmit={s.submit}>
      <Group title="Page heading">
        <TextField label="Title" value={form.title} onChange={(v) => set("title", v)} max={LIMITS.short} error={fe("title")} />
        <TextField label="Introduction" value={form.intro} onChange={(v) => set("intro", v)} max={LIMITS.long} rows={4} hint={PARAGRAPH_HINT} error={fe("intro")} />
      </Group>
      <Group title="Services">
        <ItemListEditor label="Services" description="Shown in this order." noun="service" items={form.items} onChange={(v) => set("items", v)} max={LIMITS.services} path="items" fe={fe} onReorder={s.clearErrors} />
      </Group>
    </SectionForm>
  );
}

export function AboutForm(props: SectionFormProps<"about">) {
  const s = useSectionForm("about", props);
  const { form, set, fe } = s;
  return (
    <SectionForm id="website-about" title="About page" description="Who the company is and what it stands for." {...s} onSubmit={s.submit}>
      <Group title="Page heading">
        <TextField label="Title" value={form.title} onChange={(v) => set("title", v)} max={LIMITS.short} error={fe("title")} />
        <TextField label="Introduction" value={form.intro} onChange={(v) => set("intro", v)} max={LIMITS.long} rows={3} hint={PARAGRAPH_HINT} error={fe("intro")} />
      </Group>
      <Group title="Story">
        <TextField label="Heading" value={form.story_title} onChange={(v) => set("story_title", v)} max={LIMITS.short} error={fe("story_title")} />
        <TextField label="Text" value={form.story_body} onChange={(v) => set("story_body", v)} max={LIMITS.long} rows={8} hint={PARAGRAPH_HINT} error={fe("story_body")} />
      </Group>
      <Group title="Values">
        <TextField label="Heading" value={form.values_title} onChange={(v) => set("values_title", v)} max={LIMITS.short} error={fe("values_title")} />
        <ItemListEditor label="Values" noun="value" items={form.values} onChange={(v) => set("values", v)} max={LIMITS.values} path="values" fe={fe} onReorder={s.clearErrors} />
      </Group>
      <Group title="Partner schools">
        <TextField label="Heading" value={form.partners_title} onChange={(v) => set("partners_title", v)} max={LIMITS.short} error={fe("partners_title")} />
        <ItemListEditor label="Partner schools" noun="school" titleLabel="School" bodyLabel="Levels or campuses" items={form.partners} onChange={(v) => set("partners", v)} max={LIMITS.partners} path="partners" fe={fe} onReorder={s.clearErrors} />
      </Group>
      <Group title="Competitions">
        <TextField label="Heading" value={form.competitions_title} onChange={(v) => set("competitions_title", v)} max={LIMITS.short} error={fe("competitions_title")} />
        <ItemListEditor label="Competitions" description="Shown in this order; put the newest first." noun="competition" titleLabel="Date" bodyLabel="Venue" items={form.competitions} onChange={(v) => set("competitions", v)} max={LIMITS.competitions} path="competitions" fe={fe} onReorder={s.clearErrors} />
      </Group>
    </SectionForm>
  );
}

export function TestimonialsForm(props: SectionFormProps<"testimonials">) {
  const s = useSectionForm("testimonials", props);
  const { form, set, fe } = s;
  return (
    <SectionForm id="website-testimonials" title="Testimonials page" description="What schools say about the company." {...s} onSubmit={s.submit}>
      <Group title="Page heading">
        <TextField label="Title" value={form.title} onChange={(v) => set("title", v)} max={LIMITS.short} error={fe("title")} />
        <TextField label="Introduction" value={form.intro} onChange={(v) => set("intro", v)} max={LIMITS.long} rows={2} error={fe("intro")} />
      </Group>
      <Group title="Testimonials">
        <TestimonialListEditor items={form.items} onChange={(v) => set("items", v)} fe={fe} onReorder={s.clearErrors} />
      </Group>
    </SectionForm>
  );
}

/** Heading of the Team page; the people are edited in TeamTab. */
export function TeamForm(props: SectionFormProps<"team">) {
  const s = useSectionForm("team", props);
  const { form, set, fe } = s;
  return (
    <SectionForm id="website-team" title="Team page heading" {...s} onSubmit={s.submit}>
      <TextField label="Title" value={form.title} onChange={(v) => set("title", v)} max={LIMITS.short} error={fe("title")} />
      <TextField label="Introduction" value={form.intro} onChange={(v) => set("intro", v)} max={LIMITS.long} rows={2} error={fe("intro")} />
    </SectionForm>
  );
}

export function ContactForm(props: SectionFormProps<"contact">) {
  const s = useSectionForm("contact", props);
  const { form, set, fe } = s;
  return (
    <SectionForm
      id="website-contact"
      title="Contact page"
      description="The email, phone, location and hours shown here come from the Site details tab."
      {...s}
      onSubmit={s.submit}
    >
      <Group title="Page heading">
        <TextField label="Title" value={form.title} onChange={(v) => set("title", v)} max={LIMITS.short} error={fe("title")} />
        <TextField label="Introduction" value={form.intro} onChange={(v) => set("intro", v)} max={LIMITS.long} rows={3} hint={PARAGRAPH_HINT} error={fe("intro")} />
      </Group>
      <Group title="Contact form">
        <StringListEditor
          label='Choices for "What is it about?"'
          description="Visitors pick one of these when they send a message. At least one is needed."
          noun="choice"
          values={form.subjects}
          onChange={(v) => set("subjects", v)}
          min={LIMITS.subjectsMin}
          max={LIMITS.subjectsMax}
          maxLength={LIMITS.short}
          path="subjects"
          fe={fe}
          onReorder={s.clearErrors}
        />
      </Group>
    </SectionForm>
  );
}

export function SiteForm(props: SectionFormProps<"site">) {
  const s = useSectionForm("site", props);
  const { form, set, fe } = s;
  const seconds = form.slide_seconds;
  return (
    <SectionForm id="website-site" title="Site details" description="Shown on every page: the header, the footer and the Contact page." {...s} onSubmit={s.submit}>
      <Group title="Name">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Company name" value={form.name} onChange={(v) => set("name", v)} max={LIMITS.short} error={fe("name")} />
          <TextField label="Tagline" value={form.tagline} onChange={(v) => set("tagline", v)} max={LIMITS.short} hint="A short line under the name." error={fe("tagline")} />
        </div>
      </Group>
      <Group title="Contact details">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Email" type="email" value={form.email} onChange={(v) => set("email", v)} max={LIMITS.short} error={fe("email")} />
          <TextField label="Phone" type="tel" value={form.phone} onChange={(v) => set("phone", v)} max={LIMITS.short} placeholder="+254 700 000 000" error={fe("phone")} />
          <TextField label="Location" value={form.location} onChange={(v) => set("location", v)} max={LIMITS.short} placeholder="Nairobi, Kenya" error={fe("location")} />
          <TextField label="Opening hours" value={form.hours} onChange={(v) => set("hours", v)} max={LIMITS.short} placeholder="Monday to Friday, 8:00 am to 5:00 pm" error={fe("hours")} />
        </div>
      </Group>
      <Group title="Footer and slideshow">
        <TextField label="Footer text" value={form.footer_text} onChange={(v) => set("footer_text", v)} max={LIMITS.footer} rows={2} hint="A sentence at the bottom of every page." error={fe("footer_text")} />
        <Input
          className="sm:max-w-xs"
          label="Seconds per slide"
          type="number"
          inputMode="numeric"
          required
          min={LIMITS.slideSecondsMin}
          max={LIMITS.slideSecondsMax}
          step={1}
          value={Number.isNaN(seconds) ? "" : seconds}
          onChange={(e) => set("slide_seconds", e.target.value === "" ? NaN : Number(e.target.value))}
          hint={`How long each home page photo shows before the next one (${LIMITS.slideSecondsMin}–${LIMITS.slideSecondsMax}).`}
          error={fe("slide_seconds")}
        />
      </Group>
    </SectionForm>
  );
}
