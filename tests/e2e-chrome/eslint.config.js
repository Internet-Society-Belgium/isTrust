import typescriptConfig from "@istrust/eslint-config/typescript";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  globalIgnores(["playwright-report", "test-results"]),
  ...typescriptConfig,
  // Playwright reads a fixture's dependencies from its first argument's pattern.
  {
    rules: {
      "no-empty-pattern": ["error", { allowObjectPatternsAsParameters: true }],
    },
  },
  // Node, and the current Chrome Playwright drives (ADR-0008).
  { rules: { "compat/compat": "off" } },
]);
