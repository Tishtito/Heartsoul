# HeartSoul – frontends (React)

One npm workspace with three apps and a shared package:

| Folder | What it is | Dev URL |
| --- | --- | --- |
| `apps/admin` | Admin app for Super Admins and Admins: schools, classes, teachers, learners, bulk upload, reports, settings | http://localhost:5173 |
| `apps/portal` | Teacher portal, built for phones: take, save and sign the daily register; class attendance history | http://localhost:5174 |
| `apps/web` | Company website for theheartsoul.co.ke with the contact form (sends to info@theheartsoul.co.ke) | http://localhost:5175 |
| `packages/shared` | API client, sign-in, UI components and date helpers used by admin and portal | – |

Built with Vite, React 19, React Router 7 and Tailwind CSS 4.

## Setup

Start the Laravel API first (see `../backend/README.md`), then:

```bash
npm install                                    # installs every app at once
cp apps/admin/.env.example apps/admin/.env     # VITE_API_URL=http://localhost:8000/api
cp apps/portal/.env.example apps/portal/.env
cp apps/web/.env.example apps/web/.env

npm run dev:admin     # or dev:portal / dev:web
```

Build for production with `npm run build` (each app's files land in `apps/<app>/dist`).
Set `VITE_API_URL` to the live API address before building, and add each app's live URL to
`CORS_ALLOWED_ORIGINS` in the backend `.env`.

## Website text

The website's wording and home page slideshow are edited in the admin app under **Website** (Super Admins only):
one tab each for the slideshow, Home, Services, About, Team, Testimonials, Contact and Site details (name, contact details, footer,
seconds per slide). Changes are saved through the API and show the next time a visitor opens a page.

Until someone edits them, the backend serves the starting text from the company profile; `apps/web/src/content.ts` holds the same defaults
so the site still renders while loading or if the API is down. The endpoints, shapes and limits are in
[docs/website-api.md](docs/website-api.md). Set `VITE_WEB_URL` in `apps/admin/.env` so the admin's
"View website" link opens the right site.
