import astroConfig from "@istrust/eslint-config/astro";
import solidConfig from "@istrust/eslint-config/solid";
import typescriptConfig from "@istrust/eslint-config/typescript";
import { defineConfig } from "eslint/config";

export default defineConfig([
  ...typescriptConfig,
  ...astroConfig,
  ...solidConfig,
  {
    // The apps supply what they can do and lay out the page. The brief
    // does the rest (ADR-0006).
    files: ["src/**/*.{ts,tsx,astro}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex:
                "^@istrust/(lookup|rules|ui/(?!brief/index$|kit/|components/))",
              message:
                "apps import only brief/index, kit and components (ADR-0006).",
            },
          ],
        },
      ],
    },
  },
]);
