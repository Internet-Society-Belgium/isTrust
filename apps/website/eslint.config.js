import astroConfig from "@istrust/eslint-config/astro";
import solidConfig from "@istrust/eslint-config/solid";
import typescriptConfig, {
  parent_imports,
} from "@istrust/eslint-config/typescript";
import { defineConfig } from "eslint/config";

export default defineConfig([
  ...typescriptConfig,
  ...astroConfig,
  ...solidConfig,
  {
    // The app lays out the page around the brief (ADR-0007).
    files: ["src/**/*.{ts,tsx,astro}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            parent_imports,
            {
              regex: "^@istrust/(lookup|rules)(/|$)",
              message:
                "apps import the brief, kit and shell of @istrust/ui only (ADR-0007).",
            },
          ],
        },
      ],
    },
  },
]);
