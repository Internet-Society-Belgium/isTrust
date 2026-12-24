import solidConfig from "@istrust/eslint-config/solid";
import typescriptonfig from "@istrust/eslint-config/typescript";
import { defineConfig } from "eslint/config";

// The layers of `src` (ADR-0006): kit ← async, and kit ← evidence ← brief. A
// layer may not import the layers above it, wherever the importing file sits.
const above = (...layers) => ({
  group: layers.flatMap((layer) => [`**/${layer}`, `**/${layer}/**`]),
  message: "A layer imports only the layers below it (ADR-0006).",
});
const findings = {
  group: ["@istrust/lookup", "@istrust/rules"],
  message: "kit and async components take plain props, not findings.",
};
// kit may still name lookup's types (ADR-0006), never its values.
const findings_but_types = {
  ...findings,
  message: "kit imports only types from lookup, with `import type`.",
  allowTypeImports: true,
};

export default defineConfig([
  ...typescriptonfig,
  ...solidConfig,
  {
    files: ["src/kit/**"],
    rules: {
      // The TypeScript rule, which tells a type import from a value one.
      "no-restricted-imports": "off",
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [findings_but_types, above("async", "evidence", "brief")],
        },
      ],
    },
  },
  {
    files: ["src/async/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [findings, above("evidence", "brief")] },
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
