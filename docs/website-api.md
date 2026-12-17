# Website content API (contract)

The company website (`apps/web`) shows content that Super Admins edit in the admin app (`apps/admin`, menu **Website**).
The Laravel API (`backend/`) stores it. All three code to this file; do not change a name or shape without updating it here.

Base URL: `{VITE_API_URL}` (e.g. `http://localhost:8000/api`). JSON everywhere except the slide upload (multipart).
Errors are Laravel's: `422 { message, errors: { "field.path": ["..."] } }`, `401`, `403`, `404`.

## Content shape

Five **sections**, each a JSON object. Every field is always present in responses (stored values are merged over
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
```

### Validation (backend enforces, admin mirrors in the UI)
- Every string field: required. Titles / labels / `name` / `tagline` / `phone` / `location` / `hours` / item `title` / subjects: max 150 chars.
  `footer_text`: max 300. Bodies and `intro` / item `body`: max 5000.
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
  "contact": { ...ContactSection },
  "slides": [ { "id": 3, "image_url": "https://api.../storage/slides/abc.jpg", "caption": "Lorem ipsum" } ]
}
```
`slides`: only active ones, ordered by `sort_order` then `id`. May be empty (the website then shows only its built-in artwork slide, which is always first anyway).

### Super Admin only (bearer token, `role:super_admin`; Admins and teachers get 403)
| Method & path | Body | Response |
| --- | --- | --- |
| `PUT /website/{key}` — key ∈ `site, home, services, about, contact`, other → 404 | the whole section object (replaces it) | 200, the saved section object |
| `GET /website/slides` | – | 200, `AdminSlide[]` (all, active and inactive, in order) |
| `POST /website/slides` | multipart: `image` (jpg/jpeg/png/webp, max 5 MB), optional `caption` (max 150) | 201, `AdminSlide` (active, placed last) |
| `PUT /website/slides/{id}` | `{ "caption"?: string\|null, "is_active"?: boolean }` | 200, `AdminSlide` |
| `POST /website/slides/order` | `{ "ids": [5, 3, 9] }` — every slide id, new order | 200, `AdminSlide[]` |
| `DELETE /website/slides/{id}` | – | 204 (image file removed too) |

Each change writes an audit-log entry (`website_updated`, `website_slide_added`, `website_slide_updated`, `website_slides_reordered`, `website_slide_deleted`).

## Defaults (placeholder until the client sends real copy)

The backend (`SiteContent::DEFAULTS`) and the website (`apps/web/src/content.ts`, used while loading or if the API is down) hold **the same** values:

```json
{
  "site": {
    "name": "Heart and Soul Studio",
    "tagline": "Take more chances, dance more dances.",
    "email": "info@theheartsoul.co.ke",
    "phone": "+254 700 000 000",
    "location": "Nairobi, Kenya",
    "hours": "Monday to Friday, 8:00 am to 5:00 pm",
    "footer_text": "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
    "slide_seconds": 6
  },
  "home": {
    "hero_title": "Lorem ipsum dolor sit amet.",
    "hero_body": "Consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation.",
    "hero_primary_label": "Get in touch",
    "hero_secondary_label": "Our services",
    "intro_title": "Lorem ipsum dolor sit amet, consectetur.",
    "intro_body": "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer nec odio. Praesent libero. Sed cursus ante dapibus diam. Sed nisi.\n\nNulla quis sem at nibh elementum imperdiet. Duis sagittis ipsum. Praesent mauris. Fusce nec tellus sed augue semper porta.",
    "highlights_title": "Why lorem ipsum",
    "highlights": [
      { "title": "Lorem ipsum", "body": "Mauris massa. Vestibulum lacinia arcu eget nulla. Class aptent taciti sociosqu ad litora torquent." },
      { "title": "Dolor sit amet", "body": "Curabitur sodales ligula in libero. Sed dignissim lacinia nunc. Curabitur tortor pellentesque nibh." },
      { "title": "Consectetur", "body": "Aenean quam. In scelerisque sem at dolor. Maecenas mattis. Sed convallis tristique sem." }
    ]
  },
  "services": {
    "title": "Our services",
    "intro": "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Proin ut ligula vel nunc egestas porttitor.",
    "items": [
      { "title": "Lorem ipsum", "body": "Morbi lectus risus, iaculis vel, suscipit quis, luctus non, massa. Fusce ac turpis quis ligula lacinia aliquet." },
      { "title": "Dolor sit", "body": "Mauris ipsum. Nulla metus metus, ullamcorper vel, tincidunt sed, euismod in, nibh. Quisque volutpat condimentum velit." },
      { "title": "Amet consectetur", "body": "Class aptent taciti sociosqu ad litora torquent per conubia nostra, per inceptos himenaeos. Nam nec ante." },
      { "title": "Adipiscing elit", "body": "Sed lacinia, urna non tincidunt mattis, tortor neque adipiscing diam, a cursus ipsum ante quis turpis." },
      { "title": "Sed do eiusmod", "body": "Nulla facilisi. Ut fringilla. Suspendisse potenti. Nunc feugiat mi a tellus consequat imperdiet." },
      { "title": "Tempor incididunt", "body": "Vestibulum sapien. Proin quam. Etiam ultrices. Suspendisse in justo eu magna luctus suscipit." }
    ]
  },
  "about": {
    "title": "About us",
    "intro": "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed non risus. Suspendisse lectus tortor, dignissim sit amet.",
    "story_title": "Our story",
    "story_body": "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Cras elementum ultrices diam. Maecenas ligula massa, varius a, semper congue, euismod non, mi.\n\nProin porttitor, orci nec nonummy molestie, enim est eleifend mi, non fermentum diam nisl sit amet erat. Duis semper. Duis arcu massa, scelerisque vitae, consequat in, pretium a, enim.\n\nPellentesque congue. Ut in risus volutpat libero pharetra tempor. Cras vestibulum bibendum augue.",
    "values_title": "What we believe",
    "values": [
      { "title": "Lorem", "body": "Praesent egestas leo in pede. Praesent blandit odio eu enim. Pellentesque sed dui ut augue blandit sodales." },
      { "title": "Ipsum", "body": "Vestibulum ante ipsum primis in faucibus orci luctus et ultrices posuere cubilia curae." },
      { "title": "Dolor", "body": "Aliquam nibh. Mauris ac mauris sed pede pellentesque fermentum. Maecenas adipiscing ante non diam sodales hendrerit." },
      { "title": "Sit amet", "body": "Ut velit mauris, egestas sed, gravida nec, ornare ut, mi. Aenean ut orci vel massa suscipit pulvinar." }
    ]
  },
  "contact": {
    "title": "Contact us",
    "intro": "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Every message goes straight to our office.",
    "subjects": ["General enquiry", "Lorem ipsum", "Dolor sit amet", "Something else"]
  }
}
```
