import solidConfig from "@istrust/eslint-config/solid";
import typescriptonfig from "@istrust/eslint-config/typescript";
import { defineConfig } from "eslint/config";

// The layers of `src` (ADR-0006): kit ← components ← async, and kit ←
// components ← evidence ← brief. A layer may not import the layers above it,
// wherever the importing file sits.
const above = (...layers) => ({
  group: layers.flatMap((layer) => [`**/${layer}`, `**/${layer}/**`]),
  message: "A layer imports only the layers below it (ADR-0006).",
});
// components and async name lookup's and rules' types (ADR-0006), never their values.
const types_only = {
  group: ["@istrust/lookup", "@istrust/rules"],
  message:
    "components and async import only types from lookup and rules, with `import type`.",
  allowTypeImports: true,
};
// kit is generic: no isTrust package, not even a type or a translation.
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
      // The TypeScript rule, which tells a type import from a value one.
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
