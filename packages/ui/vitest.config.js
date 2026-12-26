import { fileURLToPath } from "node:url";
import { playwright } from "@vitest/browser-playwright";
import solid from "vite-plugin-solid";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: [
      // Solid's server build has no reactivity, and the brief model's tests
      // need it. `solid-js/web` stays the server build, so `isServer` holds.
      {
        find: /^solid-js$/,
        replacement: fileURLToPath(
          import.meta.resolve("solid-js/dist/solid.js"),
        ),
      },
    ],
  },
  test: {
    setupFiles: ["./vitest.setup.ts"],
    projects: [
      // Pure logic, in Node.
      {
        extends: true,
        test: {
          name: "node",
          include: ["src/**/*.test.ts"],
          exclude: ["src/**/*.browser.test.ts"],
        },
      },
      // What needs a real page (the top layer, focus, keys): in Chromium,
      // offline, the browser the E2E tests install.
      {
        extends: true,
        // Components' JSX, in the browser only: the node tests have none.
        plugins: [solid()],
        test: {
          name: "browser",
          include: ["src/**/*.browser.test.{ts,tsx}"],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});
