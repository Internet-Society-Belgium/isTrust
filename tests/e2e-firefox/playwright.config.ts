import { defineConfig } from "@playwright/test";
import type { Options } from "./src/fixtures/test";

// E2E tests of the Firefox extension, run against its build
// (`apps/webextension/dist/firefox-mv2`) in a pinned Firefox (src/firefox.ts).
// Turbo builds it first: run through `npm run test:e2e` from the repo root.
// Offline: every request is answered from tests/e2e-shared/scenarios.

const is_ci = process.env.CI !== undefined;

export default defineConfig<Options>({
  testDir: "./src/tests",
  fullyParallel: true,
  forbidOnly: is_ci,
  retries: is_ci ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  // Each test launches Firefox and installs the add-on before the checks run:
  // slower than Chromium, more so on a loaded machine.
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: {
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "extension",
      testMatch: /(^|\/)extension\.spec\.ts$/,
    },
  ],
});
