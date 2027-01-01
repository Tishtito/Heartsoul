import { useState } from "react";
import ContactCta from "../components/ContactCta";
import PageHeader from "../components/PageHeader";
import Paragraphs from "../components/Paragraphs";
import type { TeamMember } from "../content";
import { usePageTitle } from "../usePageTitle";
import { useSiteContent } from "../useSiteContent";

/** "CPA Benjamin Kunusia" → "BK": the last two words, so titles in front are left out. */
function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

/** The photo, or the person's initials when there is none or it fails to load. */
function Portrait({ member }: { member: TeamMember }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (member.photo_url && member.photo_url !== failedUrl) {
    return (
      <img
        src={member.photo_url}
        alt={member.name}
        loading="lazy"
        onError={() => setFailedUrl(member.photo_url)}
        className="aspect-[4/5] w-full bg-ink object-cover object-top"
      />
    );
  }
  return (
    <div className="relative isolate flex aspect-[4/5] w-full items-center justify-center overflow-hidden bg-ink" aria-hidden="true">
      <img src="/brand/wave-ribbon.webp" alt="" className="pointer-events-none absolute -right-24 -top-6 -z-10 w-[42rem] max-w-none opacity-50" />
      <span className="font-display text-7xl text-sun">{initials(member.name)}</span>
    </div>
  );
}

export default function TeamPage() {
  usePageTitle("Team");
  const { team, team_members: members } = useSiteContent().content;

  return (
    <>
      <PageHeader eyebrow="Team" title={team.title} intro={team.intro} />

      <section className="bg-mist py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {members.map((m) => (
              <li key={m.id} className="overflow-hidden rounded-[1.75rem] bg-white">
                <Portrait member={m} />
                <div className="p-7 sm:p-8">
                  <h2 className="font-display text-3xl leading-tight">{m.name}</h2>
                  <p className="mt-2 font-semibold text-ink-soft">{m.role}</p>
                  {m.bio && <Paragraphs text={m.bio} className="mt-5 leading-relaxed text-ink-soft" />}
                </div>
              </li>
            ))}
          </ul>
          {members.length === 0 && <p className="text-lg text-ink-soft">Team details coming soon.</p>}
        </div>
      </section>

      <ContactCta />
    </>
  );
}
