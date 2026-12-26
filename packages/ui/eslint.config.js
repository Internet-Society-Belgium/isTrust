import solidConfig from "@istrust/eslint-config/solid";
import typescriptonfig from "@istrust/eslint-config/typescript";
import { defineConfig } from "eslint/config";

// ADR-0007: a folder may not import the folders above it.
const above = (...folders) => ({
  group: folders.flatMap((folder) => [`**/${folder}`, `**/${folder}/**`]),
  message: "A folder imports only the folders below it (ADR-0007).",
});
const types_only = {
  group: ["@istrust/lookup", "@istrust/rules"],
  message:
    "shell, brief/parts and brief/state import only types from lookup and rules, with `import type`.",
  allowTypeImports: true,
};
const generic = {
  group: ["@istrust/*"],
  message: "kit is generic: its labels come in props (ADR-0007).",
};
const restrict = (files, patterns, ignores = []) => ({
  files,
  ignores,
  rules: { "no-restricted-imports": ["error", { patterns }] },
});
// Its TypeScript twin tells a type import from a value one.
const restrict_types = (files, patterns) => ({
  files,
  rules: {
    "no-restricted-imports": "off",
    "@typescript-eslint/no-restricted-imports": [
      "error",
      { patterns: [types_only, ...patterns] },
    ],
  },
});

const brief_above_state = ["evidence", "sections", "model", "view"];

export default defineConfig([
  ...typescriptonfig,
  ...solidConfig,
  restrict(["src/kit/**"], [generic, above("shell", "brief")]),
  restrict_types(["src/shell/**"], [above("brief")]),
  restrict_types(
    ["src/brief/parts/**"],
    [above("state", ...brief_above_state)],
  ),
  restrict_types(["src/brief/state/**"], [above(...brief_above_state)]),
  restrict(
    ["src/brief/evidence/**"],
    [above("state", "sections", "model", "view")],
  ),
  restrict(
    ["src/brief/sections/**"],
    [above("model", "view")],
    ["**/*.test.ts"],
  ),
  restrict(["src/brief/model/**"], [above("view")]),
]);
