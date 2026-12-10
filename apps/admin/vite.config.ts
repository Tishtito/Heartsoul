import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { heartsoulBrand } from "../../packages/shared/vite-brand";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    heartsoulBrand(),
    VitePWA({
      registerType: "autoUpdate", // a new deploy takes over on next load, no prompt
      injectRegister: "script-defer",
      manifest: false, // each app keeps its own public/site.webmanifest
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico,webp}"],
        globIgnores: ["og-image.png", "brand/logo.png"], // only for link previews / email, not the app
        navigateFallback: "/index.html", // deep links (/login, /classes/…) open from the home screen
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173 },
});
