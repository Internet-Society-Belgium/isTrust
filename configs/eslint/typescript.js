import eslint from "@eslint/js";
import { browserslist } from "@istrust/browsers-config";
import prettierConfig from "eslint-config-prettier";
import compat from "eslint-plugin-compat";
import { defineConfig } from "eslint/config";
import tsEslint from "typescript-eslint";

export const parent_imports = {
  regex: "^\\.\\./",
  message: "Import from a parent folder through `@/`.",
};

export const config = {
  files: ["**/*.{ts,tsx}"],
  extends: [
    tsEslint.configs.strictTypeChecked,
    // tsEslint.configs.stylisticTypeChecked,
  ],
  languageOptions: {
    parserOptions: {
      projectService: true,
      tsconfigRootDir: import.meta.dirname,
    },
    globals: {
      console: false,
    },
  },
  rules: {
    eqeqeq: ["error", "always"],
    "@typescript-eslint/strict-boolean-expressions": "error",
    "no-restricted-imports": ["error", { patterns: [parent_imports] }],
  },
};

// An API missing from the oldest browsers isTrust supports fails lint (ADR-0008).
export const compat_config = {
  files: ["**/*.{ts,tsx}"],
  plugins: { compat },
  rules: { "compat/compat": "error" },
  settings: { browsers: browserslist, lintAllEsApis: true },
};

export default defineConfig(
  eslint.configs.recommended,
  prettierConfig,
  config,
  compat_config,
);
