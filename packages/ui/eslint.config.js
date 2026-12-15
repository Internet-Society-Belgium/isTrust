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
  {
    // `async` holds the loading and error boundaries (ADR-0006): it builds on
    // `kit` only.
    files: ["src/async/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@istrust/lookup", "@istrust/rules"],
              message: "async components take plain props, not findings.",
            },
            {
              regex: "^\\.\\./(?!kit/)",
              message: "async imports only kit (ADR-0006).",
            },
          ],
        },
      ],
    },
  },
  {
    // `evidence` is synchronous (ADR-0006): it renders findings that arrived.
    files: ["src/evidence/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^\\.\\./(?!kit/)",
              message: "evidence imports only kit (ADR-0006).",
            },
          ],
        },
      ],
    },
  },
]);
