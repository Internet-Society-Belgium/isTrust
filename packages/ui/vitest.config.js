import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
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
  },
});
