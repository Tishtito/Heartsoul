/**
 * Website content. Super Admins edit it in the admin app (menu "Website"); the site reads it from
 * `GET {VITE_API_URL}/website` (see frontend/docs/website-api.md). DEFAULT_CONTENT holds the same starting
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
  partners_title: string;
  /** School name + levels or campuses. */
  partners: Item[];
  competitions_title: string;
  /** Date + venue. */
  competitions: Item[];
}

export interface Testimonial {
  /** Short version for the home page. */
  excerpt: string;
  quote: string;
  name: string;
  role: string;
  organisation: string;
}

export interface TestimonialsSection {
  title: string;
  intro: string;
  items: Testimonial[];
}

/** Heading of the Team page; the people are `team_members`. */
export interface TeamSection {
  title: string;
  intro: string;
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

/** Public team member shape. */
export interface TeamMember {
  id: number;
  name: string;
  role: string;
  bio: string | null;
  photo_url: string | null;
}

export interface SiteContent {
  site: SiteSection;
  home: HomeSection;
  services: ServicesSection;
  about: AboutSection;
  testimonials: TestimonialsSection;
  team: TeamSection;
  contact: ContactSection;
  slides: Slide[];
  team_members: TeamMember[];
}

export type SectionKey = Exclude<keyof SiteContent, "slides" | "team_members">;

export const SECTION_KEYS: SectionKey[] = ["site", "home", "services", "about", "testimonials", "team", "contact"];

export const DEFAULT_CONTENT: SiteContent = {
  site: {
    name: "Heart and Soul Studio",
    tagline: "Take more chances, dance more dances.",
    email: "info@theheartsoul.co.ke",
    phone: "+254 725 608 026",
    location: "P.O. Box 11988 – 00400, Nairobi, Kenya",
    hours: "Monday to Friday, 8:00 am to 5:00 pm",
    footer_text: "Classical ballet and contemporary dance education for international and leading private schools.",
    slide_seconds: 6,
  },
  home: {
    hero_title: "Ballet and contemporary dance for schools.",
    hero_body: "We partner with international and leading private schools to bring structured, age-appropriate dance education to young learners.",
    hero_primary_label: "Get in touch",
    hero_secondary_label: "Our services",
    intro_title: "Dance is a vital catalyst for child development.",
    intro_body: "Heart and Soul Studio is a premier performing arts organization specializing in the delivery of classical ballet and contemporary dance education tailored for international and leading private schools. We integrate technical dance training into recognized educational frameworks.\n\nBy offering structured, age-appropriate programs, we partner with academic institutions to cultivate artistic excellence, physical literacy, personal discipline, and emotional intelligence in young learners.",
    highlights_title: "Key benefits of ballet education",
    highlights: [
      { title: "Posture & Core Alignment", body: "Develops strong postural alignment, spinal awareness, and core balance from an early age, mitigating sedentary habits." },
      { title: "Physical Agility & Strength", body: "Builds lean muscle tone, joint flexibility, spatial coordination, and overall physical stamina." },
      { title: "Discipline & Academic Focus", body: "Learning ballet choreography requires high concentration, memory, and repetition: habits that directly transfer to classroom productivity." },
      { title: "Musicality & Rhythm Recognition", body: "Trains students to break down musical tempos, counts, and phrasing, broadening auditory appreciation." },
      { title: "Confidence & Stage Presence", body: "Regular performance opportunities cultivate self-assurance, overcoming stage anxiety and instilling personal pride." },
      { title: "Creative & Emotional Release", body: "Offers a healthy, expressive channel for managing stress, processing emotions, and fostering creative innovation." },
    ],
  },
  services: {
    title: "Our services",
    intro: "We teach at partner schools during term and at our studio in the holidays, for learners aged 3 to 15, from Kindergarten, PP1 and PP2 through Primary and Junior Secondary.",
    items: [
      { title: "Curriculum-Integrated Classes", body: "Taught on partner school grounds during scheduled physical education or creative arts periods." },
      { title: "After-School Clubs", body: "Structured as part of the school's official extracurricular directory and managed directly by our qualified instructors." },
      { title: "Studio Intensive Camps", body: "Conducted at Heart and Soul Studio facilities during school holiday breaks." },
      { title: "Specialized Workshops", body: "Masterclasses, intensive technique building, choreography creation, and preparation for external performances and competitions." },
      { title: "Termly Progress Reports", body: "Individual evaluations at the end of each academic term, detailing technical achievement, attendance, effort, musicality, and personal growth milestones." },
      { title: "Interschool Competitions & Recitals", body: "Events where students demonstrate their skills, represent their schools in interschool dance competitions, and earn performance certificates and trophies." },
    ],
  },
  about: {
    title: "About us",
    intro: "A performing arts organization bringing classical ballet and contemporary dance into schools.",
    story_title: "Our story",
    story_body: "Heart and Soul Studio was founded on the belief that dance is a vital catalyst for child development. Our vision is to be the leading provider of ballet and contemporary dance programmes, setting the benchmark for quality performing arts education across partner schools and dedicated studio centres.\n\nOur teaching modules align with leading educational systems, so partner schools can embed dance into their physical education or co-curricular offerings. In the Competency-Based Curriculum (CBC), they complement the Creative Arts and Physical & Health Education learning areas by developing communication, collaboration, self-efficacy, and creative expression. In the Cambridge International Curriculum, they align with Early Years Foundation Stage (EYFS) physical development goals and primary creative arts tracks.\n\nOur motto: Grace in Motion, Dance More Dances.",
    values_title: "Nurturing the complete child",
    values: [
      { title: "Physical Development", body: "Developing core strength, flexibility, coordination, posture, and motor control." },
      { title: "Cognitive Growth", body: "Enhancing memory retention, spatial awareness, musical timing, and concentration." },
      { title: "Emotional Mastery", body: "Building confidence, emotional resilience, self-expression, and poise under pressure." },
      { title: "Social & Character Ethics", body: "Fostering discipline, teamwork, respect, patience, and mutual encouragement." },
    ],
    partners_title: "Our partner schools",
    partners: [
      { title: "Swaminerayan School", body: "Kindergarten and Primary" },
      { title: "Kiota Schools", body: "CBE and Cambridge: Dennis Pritt, Kasuku and Karen campuses" },
      { title: "Faulu Schools", body: "Kindergarten and Primary" },
      { title: "Emerald International Schools", body: "Kindergarten and Grade School" },
      { title: "St. Louis Schools", body: "Kindergarten and Primary" },
      { title: "Shadel International Schools", body: "Kindergarten and Primary: Kileleshwa and Ridgeways campuses" },
      { title: "Diamond Junior Schools", body: "Kindergarten and Primary: Cristal Rivers and South B campuses" },
      { title: "Kinderville Schools", body: "Kindergarten and Primary: Sabaki, Syokimau and Kitengela campuses" },
      { title: "Abacus Schools", body: "Kindergarten and Grade School" },
      { title: "Sony Sugar Complex Schools", body: "Kindergarten and Primary" },
    ],
    competitions_title: "Competitions",
    competitions: [
      { title: "2027", body: "Upcoming. Venue to be confirmed." },
      { title: "18 July 2026", body: "Tangaza University College" },
      { title: "22 July 2023", body: "Kiota School, Kasuku Campus" },
    ],
  },
  testimonials: {
    title: "What schools say",
    intro: "Words from the schools we work with.",
    items: [
      {
        excerpt: "We confidently recommend Heart and Soul Company to any institution or organisation seeking reliable, professional and dedicated ballet instruction services.",
        quote: "We are pleased to write about Heart and Soul Company for their outstanding service in providing ballet lessons to our Kindergarten and Primary School learners for over ten years.\n\nThroughout our longstanding partnership, Heart and Soul Company has consistently demonstrated a high level of professionalism, commitment and dedication to nurturing the talents and abilities of young learners through ballet dance. We particularly commend their excellent time management, punctuality, reliability and effective communication skills, which have made coordination and programme delivery seamless.\n\nBeyond their professionalism, Heart and Soul Company has demonstrated a genuine passion for working with children, creating an environment that encourages confidence, creativity, discipline and self-expression.\n\nWe highly appreciate their consistency and the positive contribution they have made to our learners over the years. We confidently recommend Heart and Soul Company to any institution or organisation seeking reliable, professional and dedicated ballet instruction services.",
        name: "Ms. Racheal W. Nganga",
        role: "School Administrator",
        organisation: "Abacus International School",
      },
    ],
  },
  team: {
    title: "Meet our team",
    intro: "The people who lead Heart and Soul Studio.",
  },
  contact: {
    title: "Contact us",
    intro: "Ask about bringing dance to your school, holiday programmes or our next competition. Every message goes straight to our office.",
    subjects: ["General enquiry", "School partnership", "Holiday programmes", "Competitions and recitals", "Something else"],
  },
  slides: [],
  team_members: [
    { id: 1, name: "Julian Kabagenyi", role: "Director", bio: null, photo_url: null },
    { id: 2, name: "CPA Benjamin Kunusia", role: "Finance & Operations Manager", bio: null, photo_url: null },
    { id: 3, name: "Janet Ndubi", role: "Headteacher", bio: null, photo_url: null },
  ],
};

/** Splits plain text into paragraphs on blank lines. */
export function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
