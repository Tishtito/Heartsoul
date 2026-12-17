/**
 * Website content. Super Admins edit it in the admin app (menu "Website"); the site reads it from
 * `GET {VITE_API_URL}/website` (see frontend/docs/website-api.md). DEFAULT_CONTENT holds the same placeholder
 * values as the backend and is shown while loading or when the API cannot be reached.
 */

export interface Item {
  title: string;
  body: string;
}

export interface SiteSection {
  name: string;
  tagline: string;
  email: string;
  phone: string;
  location: string;
  hours: string;
  footer_text: string;
  /** Seconds each hero slide shows (3–30). */
  slide_seconds: number;
}

export interface HomeSection {
  hero_title: string;
  hero_body: string;
  hero_primary_label: string;
  hero_secondary_label: string;
  intro_title: string;
  intro_body: string;
  highlights_title: string;
  highlights: Item[];
}

export interface ServicesSection {
  title: string;
  intro: string;
  items: Item[];
}

export interface AboutSection {
  title: string;
  intro: string;
  story_title: string;
  story_body: string;
  values_title: string;
  values: Item[];
}

export interface ContactSection {
  title: string;
  intro: string;
  subjects: string[];
}

export interface Slide {
  id: number;
  image_url: string;
  caption: string | null;
}

export interface SiteContent {
  site: SiteSection;
  home: HomeSection;
  services: ServicesSection;
  about: AboutSection;
  contact: ContactSection;
  slides: Slide[];
}

export type SectionKey = Exclude<keyof SiteContent, "slides">;

export const SECTION_KEYS: SectionKey[] = ["site", "home", "services", "about", "contact"];

export const DEFAULT_CONTENT: SiteContent = {
  site: {
    name: "Heart and Soul Studio",
    tagline: "Take more chances, dance more dances.",
    email: "info@theheartsoul.co.ke",
    phone: "+254 700 000 000",
    location: "Nairobi, Kenya",
    hours: "Monday to Friday, 8:00 am to 5:00 pm",
    footer_text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
    slide_seconds: 6,
  },
  home: {
    hero_title: "Lorem ipsum dolor sit amet.",
    hero_body:
      "Consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation.",
    hero_primary_label: "Get in touch",
    hero_secondary_label: "Our services",
    intro_title: "Lorem ipsum dolor sit amet, consectetur.",
    intro_body:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer nec odio. Praesent libero. Sed cursus ante dapibus diam. Sed nisi.\n\nNulla quis sem at nibh elementum imperdiet. Duis sagittis ipsum. Praesent mauris. Fusce nec tellus sed augue semper porta.",
    highlights_title: "Why lorem ipsum",
    highlights: [
      { title: "Lorem ipsum", body: "Mauris massa. Vestibulum lacinia arcu eget nulla. Class aptent taciti sociosqu ad litora torquent." },
      { title: "Dolor sit amet", body: "Curabitur sodales ligula in libero. Sed dignissim lacinia nunc. Curabitur tortor pellentesque nibh." },
      { title: "Consectetur", body: "Aenean quam. In scelerisque sem at dolor. Maecenas mattis. Sed convallis tristique sem." },
    ],
  },
  services: {
    title: "Our services",
    intro: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Proin ut ligula vel nunc egestas porttitor.",
    items: [
      { title: "Lorem ipsum", body: "Morbi lectus risus, iaculis vel, suscipit quis, luctus non, massa. Fusce ac turpis quis ligula lacinia aliquet." },
      { title: "Dolor sit", body: "Mauris ipsum. Nulla metus metus, ullamcorper vel, tincidunt sed, euismod in, nibh. Quisque volutpat condimentum velit." },
      { title: "Amet consectetur", body: "Class aptent taciti sociosqu ad litora torquent per conubia nostra, per inceptos himenaeos. Nam nec ante." },
      { title: "Adipiscing elit", body: "Sed lacinia, urna non tincidunt mattis, tortor neque adipiscing diam, a cursus ipsum ante quis turpis." },
      { title: "Sed do eiusmod", body: "Nulla facilisi. Ut fringilla. Suspendisse potenti. Nunc feugiat mi a tellus consequat imperdiet." },
      { title: "Tempor incididunt", body: "Vestibulum sapien. Proin quam. Etiam ultrices. Suspendisse in justo eu magna luctus suscipit." },
    ],
  },
  about: {
    title: "About us",
    intro: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed non risus. Suspendisse lectus tortor, dignissim sit amet.",
    story_title: "Our story",
    story_body:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Cras elementum ultrices diam. Maecenas ligula massa, varius a, semper congue, euismod non, mi.\n\nProin porttitor, orci nec nonummy molestie, enim est eleifend mi, non fermentum diam nisl sit amet erat. Duis semper. Duis arcu massa, scelerisque vitae, consequat in, pretium a, enim.\n\nPellentesque congue. Ut in risus volutpat libero pharetra tempor. Cras vestibulum bibendum augue.",
    values_title: "What we believe",
    values: [
      { title: "Lorem", body: "Praesent egestas leo in pede. Praesent blandit odio eu enim. Pellentesque sed dui ut augue blandit sodales." },
      { title: "Ipsum", body: "Vestibulum ante ipsum primis in faucibus orci luctus et ultrices posuere cubilia curae." },
      { title: "Dolor", body: "Aliquam nibh. Mauris ac mauris sed pede pellentesque fermentum. Maecenas adipiscing ante non diam sodales hendrerit." },
      { title: "Sit amet", body: "Ut velit mauris, egestas sed, gravida nec, ornare ut, mi. Aenean ut orci vel massa suscipit pulvinar." },
    ],
  },
  contact: {
    title: "Contact us",
    intro: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Every message goes straight to our office.",
    subjects: ["General enquiry", "Lorem ipsum", "Dolor sit amet", "Something else"],
  },
  slides: [],
};

/** Splits plain text into paragraphs on blank lines. */
export function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
