import solidConfig from "@istrust/eslint-config/solid";
import typescriptConfig, {
  parent_imports,
} from "@istrust/eslint-config/typescript";
import { defineConfig } from "eslint/config";

// ADR-0007: a folder may not import the folders above it.
const above = (...folders) => ({
  group: folders.flatMap((folder) => [`@/${folder}`, `@/${folder}/**`]),
  message: "A folder imports only the folders below it (ADR-0007).",
});
const types_only = {
  group: ["@istrust/lookup", "@istrust/rules"],
  message:
    "shell, brief/env, brief/parts and brief/state import only types from lookup and rules, with `import type`.",
  allowTypeImports: true,
};
const generic = {
  group: ["@istrust/*"],
  message: "kit is generic: its labels come in props (ADR-0007).",
};
const restrict = (files, patterns) => ({
  files,
  rules: {
    "no-restricted-imports": [
      "error",
      { patterns: [parent_imports, ...patterns] },
    ],
  },
});
// Its TypeScript twin tells a type import from a value one.
const restrict_types = (files, patterns) => ({
  files,
  rules: {
    "no-restricted-imports": "off",
    "@typescript-eslint/no-restricted-imports": [
      "error",
      { patterns: [parent_imports, types_only, ...patterns] },
    ],
  },
});

const brief_above_state = ["evidence", "sections", "model", "view"].map(
  (folder) => `brief/${folder}`,
);

export default defineConfig([
  ...typescriptConfig,
  ...solidConfig,
  restrict(["src/kit/**"], [generic, above("shell", "brief")]),
  restrict_types(["src/shell/**"], [above("brief")]),
  restrict_types(
    ["src/brief/env.ts"],
    [above("brief/parts", "brief/state", ...brief_above_state)],
  ),
  restrict_types(
    ["src/brief/parts/**"],
    [above("brief/state", ...brief_above_state)],
  ),
  restrict_types(["src/brief/state/**"], [above(...brief_above_state)]),
  restrict(
    ["src/brief/evidence/**"],
    [above("brief/state", "brief/sections", "brief/model", "brief/view")],
  ),
  restrict(["src/brief/sections/**"], [above("brief/model", "brief/view")]),
  restrict(["src/brief/model/**"], [above("brief/view")]),
]);
