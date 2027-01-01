# Heart and Soul brand files

Traced from the client's logo artwork (`HEART_AND_SOUL_Dance_Studio_Logo.pdf`). The vector dancer and wordmark
are exact traces of the artwork; the H, partly hidden behind the dancer's hand, was completed by mirroring.

| File | Use |
| --- | --- |
| `logo.svg` / `logo-light.svg` | Full logo as designed (dancer + "Heart and Soul" + STUDIO). `-light` = white text for dark backgrounds |
| `logo-horizontal.svg` / `logo-horizontal-light.svg` | One-line version for headers and sidebars |
| `mark.svg` | The dancer alone, in logo yellow |
| `icon.svg` | App icon: yellow dancer on a dark tile (in-app) |
| `favicon.svg`, `favicon.ico` | Browser tab icon (thicker dancer so it reads at 16–32 px) |
| `apple-touch-icon.png` | iPhone / iPad home screen (180 × 180) |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | Android / installable web app (see each app's `site.webmanifest`) |
| `og-image.png` | Picture shown when a link to any of the three apps is shared (1200 × 630). Rendered straight from the PDF artwork (ribbons, tagline and all): `tools/og-image.sh logo.pdf` |
| `wave-ribbon.webp`, `wave-mesh.webp` | Gold ribbons from the artwork, used in the website hero |
| `dancer.bin` | 3D ballet dancer on the website's home page; made by `node packages/shared/brand/tools/dancer.mjs` |

Colours: dancer yellow `#FDD908`, wordmark `#1A1A1A`, artwork grey `#E7E7E4`.
Display type in the apps: DM Serif Display (close to the logo's serif).

This folder is the only copy. The apps serve it directly through the `heartsoulBrand()` Vite plugin
(`packages/shared/vite-brand.ts`, registered in each `apps/<app>/vite.config.ts`): logos at `/brand/<file>`,
and the favicons, `apple-touch-icon.png`, `icon-*.png` and `og-image.png` at the site root. Builds copy the same
files into `dist/`. Don't put copies in `apps/<app>/public/`; only each app's own `site.webmanifest` lives there.
To rebuild after a logo change: render the PDF at 600 dpi (`pdftoppm -r 600 -png logo.pdf page`), then
`python tools/trace.py page-1.png paths.json` and `python tools/build.py paths.json out/`
(needs Python with OpenCV and NumPy, plus `rsvg-convert` and ImageMagick).
