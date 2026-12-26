import solidConfig from "@istrust/eslint-config/solid";
import typescriptonfig from "@istrust/eslint-config/typescript";
import { defineConfig } from "eslint/config";

// ADR-0006: a layer may not import the layers above it.
const above = (...layers) => ({
  group: layers.flatMap((layer) => [`**/${layer}`, `**/${layer}/**`]),
  message: "A layer imports only the layers below it (ADR-0006).",
});
const types_only = {
  group: ["@istrust/lookup", "@istrust/rules"],
  message:
    "components and async import only types from lookup and rules, with `import type`.",
  allowTypeImports: true,
};
const generic = {
  group: ["@istrust/*"],
  message: "kit is generic: its labels come in props (ADR-0006).",
};

export default defineConfig([
  ...typescriptonfig,
  ...solidConfig,
  {
    files: ["src/kit/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            generic,
            above("components", "async", "evidence", "brief"),
          ],
        },
      ],
    },
  },
  {
    files: ["src/components/**"],
    rules: {
      // Its TypeScript twin tells a type import from a value one.
      "no-restricted-imports": "off",
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [types_only, above("async", "evidence", "brief")],
        },
      ],
    },
  },
  {
    files: ["src/async/**"],
    rules: {
      "no-restricted-imports": "off",
      "@typescript-eslint/no-restricted-imports": [
        "error",
        { patterns: [types_only, above("evidence", "brief")] },
      ],
    },
  },
  {
    files: ["src/evidence/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [above("async", "brief")] },
      ],
    },
  },
]);
