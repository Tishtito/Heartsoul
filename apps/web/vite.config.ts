import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { heartsoulBrand } from "../../packages/shared/vite-brand";

export default defineConfig({
  plugins: [react(), tailwindcss(), heartsoulBrand({ waves: true })],
  server: { port: 5175, strictPort: true },
  preview: { port: 4175 },
});
