export type App = { name: "website" } | { name: "extension"; build: string };

// The Chrome build runs in any Chromium browser.
const BUILDS: Partial<Record<string, string>> = {
  chrome: "Chrome",
  edge: "Microsoft Edge",
  firefox: "Firefox",
  "safari-macos": "Safari",
  "safari-ios": "Safari",
};

export function browser_name(target: string): string {
  return BUILDS[target] ?? target;
}
