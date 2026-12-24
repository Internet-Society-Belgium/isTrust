import solidJs from "@astrojs/solid-js";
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
    optimizeDeps: {
      // The workspace packages rebuild while `npm run dev:website` runs: served
      // as they are, never from a pre-bundle that would keep an old build.
      exclude: ["@istrust/i18n", "@istrust/lookup", "@istrust/rules"],
      // What they import that is not ES modules still needs pre-bundling.
      include: [
        "@istrust/ui > @istrust/lookup > @peculiar/x509",
        "@istrust/ui > @istrust/lookup > @dnsquery/dns-packet",
      ],
    },
  },
});
