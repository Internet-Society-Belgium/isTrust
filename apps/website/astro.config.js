import solidJs from "@astrojs/solid-js";
import { build_target } from "@istrust/browsers-config";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// https://astro.build/config
export default defineConfig({
  site: "https://istrust.org",
  trailingSlash: "always",
  output: "static",
  outDir: "./dist/website",
  integrations: [solidJs()],
  vite: {
    plugins: [tailwindcss()],
    build: { target: build_target },
  },
});
