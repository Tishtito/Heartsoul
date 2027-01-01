# Website content API (contract)

The company website (`apps/web`) shows content that Super Admins edit in the admin app (`apps/admin`, menu **Website**).
The Laravel API (`backend/`) stores it. All three code to this file; do not change a name or shape without updating it here.

Base URL: `{VITE_API_URL}` (e.g. `http://localhost:8000/api`). JSON everywhere except photo uploads (multipart).
Errors are Laravel's: `422 { message, errors: { "field.path": ["..."] } }`, `401`, `403`, `404`.

## Content shape

Seven **sections**, each a JSON object. Every field is always present in responses (stored values are merged over
the defaults below, so a fresh database returns the defaults). Long text fields (`*_body`, `intro`) are plain text;
blank lines separate paragraphs (the website splits on `\n\n`). No HTML.

```ts
interface Item { title: string; body: string }

interface SiteSection {          // key "site": shared by every page (header, footer, contact details)
  name: string;                  // "Heart and Soul Studio"
  tagline: string;
  email: string;                 // valid email
  phone: string;
  location: string;
  hours: string;
  footer_text: string;
  slide_seconds: number;         // integer 3–30: how long each hero slide shows
}

interface HomeSection {          // key "home"
  hero_title: string;
  hero_body: string;
  hero_primary_label: string;    // button → /contact
  hero_secondary_label: string;  // button → /services
  intro_title: string;
  intro_body: string;
  highlights_title: string;
  highlights: Item[];            // 0–12
}

interface ServicesSection {      // key "services"
  title: string;
  intro: string;
  items: Item[];                 // 0–24
}

interface AboutSection {         // key "about"
  title: string;
  intro: string;
  story_title: string;
  story_body: string;
  values_title: string;
  values: Item[];                // 0–12
  partners_title: string;
  partners: Item[];              // 0–40: school name + levels or campuses
  competitions_title: string;
  competitions: Item[];          // 0–20: date + venue, newest first
}

interface Testimonial {
  excerpt: string;               // max 300: short version for the home page
  quote: string;                 // the full text
  name: string;
  role: string;
  organisation: string;
}

interface TestimonialsSection {  // key "testimonials"
  title: string;
  intro: string;
  items: Testimonial[];          // 0–24; the first is featured on the home page
}

interface TeamSection {          // key "team": heading of the Team page; the people are team_members
  title: string;
  intro: string;
}

interface ContactSection {       // key "contact"
  title: string;
  intro: string;
  subjects: string[];            // 1–10, options of the contact form's "What is it about?" select
}

interface Slide {                // public shape
  id: number;
  image_url: string;             // absolute URL (Laravel public disk)
  caption: string | null;
}

interface AdminSlide extends Slide {
  is_active: boolean;
  sort_order: number;
}

interface TeamMember {           // public shape
  id: number;
  name: string;
  role: string;
  bio: string | null;
  photo_url: string | null;      // absolute URL; the website shows initials when null
}

interface AdminTeamMember extends TeamMember {
  is_active: boolean;
  sort_order: number;
}
```

### Validation (backend enforces, admin mirrors in the UI)
- Every string field: required. Titles / labels / `name` / `tagline` / `phone` / `location` / `hours` / item `title` / subjects: max 150 chars.
  Testimonial `name` / `role` / `organisation`: max 150. `footer_text` and testimonial `excerpt`: max 300.
  Bodies, `intro`, item `body` and testimonial `quote`: max 5000.
- `site.email`: `email`. `site.slide_seconds`: integer 3–30.
- List limits as in the comments above. Field error keys use dot paths, e.g. `items.2.title`, `subjects.0`.

## Endpoints

### Public
`GET /website` → 200
```json
{
  "site": { ...SiteSection },
  "home": { ...HomeSection },
  "services": { ...ServicesSection },
  "about": { ...AboutSection },
  "testimonials": { ...TestimonialsSection },
  "team": { ...TeamSection },
  "contact": { ...ContactSection },
  "slides": [ { "id": 3, "image_url": "https://api.../storage/slides/abc.jpg", "caption": "Recital" } ],
  "team_members": [ { "id": 1, "name": "Julian Kabagenyi", "role": "Director", "bio": null, "photo_url": null } ]
}
```
`slides`: only active ones, ordered by `sort_order` then `id`. May be empty (the website then shows only its built-in artwork slide, which is always first anyway).
`team_members`: only active ones, in the same order.

### Super Admin only (bearer token, `role:super_admin`; Admins and teachers get 403)
| Method & path | Body | Response |
| --- | --- | --- |
| `PUT /website/{key}` — key ∈ `site, home, services, about, testimonials, team, contact`, other → 404 | the whole section object (replaces it) | 200, the saved section object |
| `GET /website/slides` | – | 200, `AdminSlide[]` (all, active and inactive, in order) |
| `POST /website/slides` | multipart: `image` (jpg/jpeg/png/webp, max 5 MB), optional `caption` (max 150) | 201, `AdminSlide` (active, placed last) |
| `PUT /website/slides/{id}` | `{ "caption"?: string\|null, "is_active"?: boolean }` | 200, `AdminSlide` |
| `POST /website/slides/order` | `{ "ids": [5, 3, 9] }` — every slide id, new order | 200, `AdminSlide[]` |
| `DELETE /website/slides/{id}` | – | 204 (image file removed too) |
| `GET /website/team-members` | – | 200, `AdminTeamMember[]` (all, in order) |
| `POST /website/team-members` | multipart: `name`, `role` (max 150), optional `bio` (max 5000), optional `photo` (as slides) | 201, `AdminTeamMember` (active, placed last) |
| `PUT /website/team-members/{id}` | any of `name`, `role`, `bio`, `is_active` | 200, `AdminTeamMember` |
| `POST /website/team-members/{id}/photo` | multipart: `photo` (replaces the old one) | 200, `AdminTeamMember` |
| `DELETE /website/team-members/{id}/photo` | – | 200, `AdminTeamMember` |
| `POST /website/team-members/order` | `{ "ids": [...] }` — every id, new order | 200, `AdminTeamMember[]` |
| `DELETE /website/team-members/{id}` | – | 204 (photo file removed too) |

Each change writes an audit-log entry (`website_updated`, `website_slide_added`, `website_slide_updated`, `website_slides_reordered`, `website_slide_deleted`, `website_team_member_added`, `website_team_member_updated`, `website_team_members_reordered`, `website_team_member_deleted`).

## Defaults (from the company profile and the Abacus testimonial letter)

The backend (`SiteContent::DEFAULTS`) and the website (`apps/web/src/content.ts`, used while loading or if the API is down) hold **the same** values.
The three starting team members are inserted by the `site_team_members` migration and repeated in `content.ts`.

```json
{
  "site": {
    "name": "Heart and Soul Studio",
    "tagline": "Take more chances, dance more dances.",
    "email": "info@theheartsoul.co.ke",
    "phone": "+254 725 608 026",
    "location": "P.O. Box 11988 – 00400, Nairobi, Kenya",
    "hours": "Monday to Friday, 8:00 am to 5:00 pm",
    "footer_text": "Classical ballet and contemporary dance education for international and leading private schools.",
    "slide_seconds": 6
  },
  "home": {
    "hero_title": "Ballet and contemporary dance for schools.",
    "hero_body": "We partner with international and leading private schools to bring structured, age-appropriate dance education to young learners.",
    "hero_primary_label": "Get in touch",
    "hero_secondary_label": "Our services",
    "intro_title": "Dance is a vital catalyst for child development.",
    "intro_body": "Heart and Soul Studio is a premier performing arts organization specializing in the delivery of classical ballet and contemporary dance education tailored for international and leading private schools. We integrate technical dance training into recognized educational frameworks.\n\nBy offering structured, age-appropriate programs, we partner with academic institutions to cultivate artistic excellence, physical literacy, personal discipline, and emotional intelligence in young learners.",
    "highlights_title": "Key benefits of ballet education",
    "highlights": [
      { "title": "Posture & Core Alignment", "body": "Develops strong postural alignment, spinal awareness, and core balance from an early age, mitigating sedentary habits." },
      { "title": "Physical Agility & Strength", "body": "Builds lean muscle tone, joint flexibility, spatial coordination, and overall physical stamina." },
      { "title": "Discipline & Academic Focus", "body": "Learning ballet choreography requires high concentration, memory, and repetition: habits that directly transfer to classroom productivity." },
      { "title": "Musicality & Rhythm Recognition", "body": "Trains students to break down musical tempos, counts, and phrasing, broadening auditory appreciation." },
      { "title": "Confidence & Stage Presence", "body": "Regular performance opportunities cultivate self-assurance, overcoming stage anxiety and instilling personal pride." },
      { "title": "Creative & Emotional Release", "body": "Offers a healthy, expressive channel for managing stress, processing emotions, and fostering creative innovation." }
    ]
  },
  "services": {
    "title": "Our services",
    "intro": "We teach at partner schools during term and at our studio in the holidays, for learners aged 3 to 15, from Kindergarten, PP1 and PP2 through Primary and Junior Secondary.",
    "items": [
      { "title": "Curriculum-Integrated Classes", "body": "Taught on partner school grounds during scheduled physical education or creative arts periods." },
      { "title": "After-School Clubs", "body": "Structured as part of the school's official extracurricular directory and managed directly by our qualified instructors." },
      { "title": "Studio Intensive Camps", "body": "Conducted at Heart and Soul Studio facilities during school holiday breaks." },
      { "title": "Specialized Workshops", "body": "Masterclasses, intensive technique building, choreography creation, and preparation for external performances and competitions." },
      { "title": "Termly Progress Reports", "body": "Individual evaluations at the end of each academic term, detailing technical achievement, attendance, effort, musicality, and personal growth milestones." },
      { "title": "Interschool Competitions & Recitals", "body": "Events where students demonstrate their skills, represent their schools in interschool dance competitions, and earn performance certificates and trophies." }
    ]
  },
  "about": {
    "title": "About us",
    "intro": "A performing arts organization bringing classical ballet and contemporary dance into schools.",
    "story_title": "Our story",
    "story_body": "Heart and Soul Studio was founded on the belief that dance is a vital catalyst for child development. Our vision is to be the leading provider of ballet and contemporary dance programmes, setting the benchmark for quality performing arts education across partner schools and dedicated studio centres.\n\nOur teaching modules align with leading educational systems, so partner schools can embed dance into their physical education or co-curricular offerings. In the Competency-Based Curriculum (CBC), they complement the Creative Arts and Physical & Health Education learning areas by developing communication, collaboration, self-efficacy, and creative expression. In the Cambridge International Curriculum, they align with Early Years Foundation Stage (EYFS) physical development goals and primary creative arts tracks.\n\nOur motto: Grace in Motion, Dance More Dances.",
    "values_title": "Nurturing the complete child",
    "values": [
      { "title": "Physical Development", "body": "Developing core strength, flexibility, coordination, posture, and motor control." },
      { "title": "Cognitive Growth", "body": "Enhancing memory retention, spatial awareness, musical timing, and concentration." },
      { "title": "Emotional Mastery", "body": "Building confidence, emotional resilience, self-expression, and poise under pressure." },
      { "title": "Social & Character Ethics", "body": "Fostering discipline, teamwork, respect, patience, and mutual encouragement." }
    ],
    "partners_title": "Our partner schools",
    "partners": [
      { "title": "Swaminerayan School", "body": "Kindergarten and Primary" },
      { "title": "Kiota Schools", "body": "CBE and Cambridge: Dennis Pritt, Kasuku and Karen campuses" },
      { "title": "Faulu Schools", "body": "Kindergarten and Primary" },
      { "title": "Emerald International Schools", "body": "Kindergarten and Grade School" },
      { "title": "St. Louis Schools", "body": "Kindergarten and Primary" },
      { "title": "Shadel International Schools", "body": "Kindergarten and Primary: Kileleshwa and Ridgeways campuses" },
      { "title": "Diamond Junior Schools", "body": "Kindergarten and Primary: Cristal Rivers and South B campuses" },
      { "title": "Kinderville Schools", "body": "Kindergarten and Primary: Sabaki, Syokimau and Kitengela campuses" },
      { "title": "Abacus Schools", "body": "Kindergarten and Grade School" },
      { "title": "Sony Sugar Complex Schools", "body": "Kindergarten and Primary" }
    ],
    "competitions_title": "Competitions",
    "competitions": [
      { "title": "2027", "body": "Upcoming. Venue to be confirmed." },
      { "title": "18 July 2026", "body": "Tangaza University College" },
      { "title": "22 July 2023", "body": "Kiota School, Kasuku Campus" }
    ]
  },
  "testimonials": {
    "title": "What schools say",
    "intro": "Words from the schools we work with.",
    "items": [
      {
        "excerpt": "We confidently recommend Heart and Soul Company to any institution or organisation seeking reliable, professional and dedicated ballet instruction services.",
        "quote": "We are pleased to write about Heart and Soul Company for their outstanding service in providing ballet lessons to our Kindergarten and Primary School learners for over ten years.\n\nThroughout our longstanding partnership, Heart and Soul Company has consistently demonstrated a high level of professionalism, commitment and dedication to nurturing the talents and abilities of young learners through ballet dance. We particularly commend their excellent time management, punctuality, reliability and effective communication skills, which have made coordination and programme delivery seamless.\n\nBeyond their professionalism, Heart and Soul Company has demonstrated a genuine passion for working with children, creating an environment that encourages confidence, creativity, discipline and self-expression.\n\nWe highly appreciate their consistency and the positive contribution they have made to our learners over the years. We confidently recommend Heart and Soul Company to any institution or organisation seeking reliable, professional and dedicated ballet instruction services.",
        "name": "Ms. Racheal W. Nganga",
        "role": "School Administrator",
        "organisation": "Abacus International School"
      }
    ]
  },
  "team": {
    "title": "Meet our team",
    "intro": "The people who lead Heart and Soul Studio."
  },
  "contact": {
    "title": "Contact us",
    "intro": "Ask about bringing dance to your school, holiday programmes or our next competition. Every message goes straight to our office.",
    "subjects": ["General enquiry", "School partnership", "Holiday programmes", "Competitions and recitals", "Something else"]
  }
}
```
