import { fileURLToPath } from "node:url";

import javascriptConfig from "./javascript.js";

/** @type {import("prettier").Config} */
export default {
  ...javascriptConfig,
  plugins: [...javascriptConfig.plugins, "prettier-plugin-tailwindcss"],
  // The theme, so the plugin sorts its classes (`text-muted`) as Tailwind's.
  tailwindStylesheet: fileURLToPath(
    new URL("../tailwind/styles.css", import.meta.url),
  ),
};
