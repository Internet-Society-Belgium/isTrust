// Adapted from https://github.com/corvudev/corvu/blob/main/packages/corvu/tsup.config.ts

import { existsSync, readdirSync, rmSync } from "node:fs";
import { solidPlugin } from "esbuild-plugin-solid";
import { defineConfig } from "tsup";

// Once per run, not per rebuild: both builds write to dist, and the Tailwind CLI
// writes styles.css only when the styles change.
for (const entry of existsSync("dist")
  ? readdirSync("dist", { withFileTypes: true })
  : []) {
  if (entry.name !== "styles.css") {
    rmSync(`dist/${entry.name}`, { recursive: true, force: true });
  }
}

/**
 * @param jsx {boolean}
 * @returns Options
 */
function generateConfig(jsx) {
  return {
    target: "esnext",
    platform: "browser",
    format: "esm",
    dts: !jsx,
    entry: [
      "src/brief/index.tsx",
      "src/kit/*/index.tsx",
      "src/shell/*/index.tsx",
    ],
    outDir: "dist/",
    treeshake: { preset: "smallest" },
    replaceNodeEnv: true,
    esbuildOptions(options) {
      if (jsx) {
        options.jsx = "preserve";
      }
    },
    outExtension() {
      if (jsx) {
        return { js: ".jsx" };
      } else {
        return {};
      }
    },
    esbuildPlugins: !jsx ? [solidPlugin({ solid: { generate: "dom" } })] : [],
  };
}

export default defineConfig([generateConfig(false), generateConfig(true)]);
