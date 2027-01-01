/**
 * Serves the Heart and Soul brand files straight from packages/shared/brand, so the apps don't keep copies.
 *
 *   /brand/<file>                                   -> brand/<file>   (logos, mark, app icon, wave images)
 *   /favicon.ico, /favicon.svg, /apple-touch-icon.png,
 *   /icon-192.png, /icon-512.png, /icon-maskable-512.png,
 *   /og-image.png                                   -> brand/<same name>
 *
 * In dev it answers those URLs from the folder; on build it copies the same files into dist/ at the same paths.
 * Usage in an app's vite.config.ts:  plugins: [react(), tailwindcss(), heartsoulBrand()]
 * The website also needs the hero ribbons and the 3D dancer:  heartsoulBrand({ waves: true })
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

const BRAND_DIR = join(dirname(fileURLToPath(import.meta.url)), "brand");

/** Icons browsers and manifests look for at the site root. */
const ROOT_FILES = ["favicon.ico", "favicon.svg", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "og-image.png"];

/** Large files used only by the website: hero ribbons and the 3D dancer. */
const WAVES = new Set(["wave-mesh.webp", "wave-ribbon.webp", "dancer.bin"]);

/** Sources used only by brand/tools to make the PNGs; not needed on the site. */
const SOURCE_ONLY = new Set(["README.md", "icon-maskable.svg", "icon-square.svg"]);

const TYPES: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
  ".bin": "application/octet-stream",
};

/** URL path (no leading slash) -> file in the brand folder. */
function brandFiles(waves: boolean): Map<string, string> {
  const files = new Map<string, string>();
  for (const name of readdirSync(BRAND_DIR)) {
    const path = join(BRAND_DIR, name);
    if (SOURCE_ONLY.has(name) || ROOT_FILES.includes(name) || (WAVES.has(name) && !waves)) continue;
    if (!statSync(path).isFile() || !TYPES[extname(name)]) continue;
    files.set(`brand/${name}`, path);
  }
  for (const name of ROOT_FILES) files.set(name, join(BRAND_DIR, name));
  return files;
}

export function heartsoulBrand({ waves = false }: { waves?: boolean } = {}): Plugin {
  return {
    name: "heartsoul-brand",

    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.method !== "GET" && req.method !== "HEAD") return next();
        const urlPath = decodeURIComponent((req.url || "").split("?")[0]).replace(/^\//, "");
        const file = brandFiles(waves).get(urlPath);
        if (!file) return next();
        try {
          const body = readFileSync(file);
          res.setHeader("Content-Type", TYPES[extname(file)]);
          res.setHeader("Cache-Control", "no-cache");
          res.end(req.method === "HEAD" ? undefined : body);
        } catch {
          next();
        }
      });
    },

    generateBundle() {
      for (const [fileName, path] of brandFiles(waves)) {
        this.emitFile({ type: "asset", fileName, source: readFileSync(path) });
      }
    },
  };
}
