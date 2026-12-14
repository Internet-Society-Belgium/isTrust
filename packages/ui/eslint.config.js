import solidConfig from "@istrust/eslint-config/solid";
import typescriptonfig from "@istrust/eslint-config/typescript";
import { defineConfig } from "eslint/config";

export default defineConfig([
  ...typescriptonfig,
  ...solidConfig,
  {
    // `kit` is the bottom layer (ADR-0006): presentational, with no findings,
    // rules or upper layers.
    files: ["src/kit/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@istrust/lookup", "@istrust/rules"],
              message: "kit components take plain props, not findings.",
            },
            {
              regex: "^\\.\\./\\.\\./",
              message: "kit imports only kit (ADR-0006).",
            },
          ],
        },
      ],
    },
  },
]);
