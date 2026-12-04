import path from "node:path";
import { Browser, computeExecutablePath, install } from "@puppeteer/browsers";

// The Firefox the tests run, pinned: the tests use Firefox's remote debugging
// protocol, which can change between versions. Bump it in its own pull request.
// `npm run install:firefox` downloads it into .firefox (ignored by git).

const firefox = {
  browser: Browser.FIREFOX,
  buildId: "stable_161.0",
  cacheDir: path.join(import.meta.dirname, "../.firefox"),
};

export const firefox_path = computeExecutablePath(firefox);

if (process.argv[2] === "install") {
  const installed = await install(firefox);
  console.log(`Firefox ${firefox.buildId}: ${installed.executablePath}`);
}
