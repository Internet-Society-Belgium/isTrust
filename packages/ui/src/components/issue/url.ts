// The app a report comes from: the website, or the extension and the build
// target it was made for (WXT's `import.meta.env.BROWSER`).
export type App = { name: "website" } | { name: "extension"; build: string };

const box = (checked: boolean) => (checked ? "x" : " ");

// `check`, when known, is the check that failed.
export function issueBug(errorMessage: string, app: App, check?: string) {
  const build = app.name === "extension" ? app.build : undefined;

  return `# Scope
Where did the error happened

- [${box(app.name === "website")}] istrust.org
- [${box(app.name === "extension")}] webextension
    - [${box(build === "chrome")}] chrome
    - [${box(build === "firefox")}] firefox
    - [${box(build?.startsWith("safari") === true)}] safari
    - [${box(build === "edge")}] edge

# Input URL or domain name


# Error message
${errorMessage}
${check === undefined ? "" : `\n# Check\n${check}\n`}`;
}

export function issueFeature(errorMessage: string) {
  return `# Is your feature request related to a problem?
${errorMessage}

# Describe the solution you'd like
A clear and concise description of what you want to happen.

# Describe alternatives you've considered
A clear and concise description of any alternative solutions or features you've considered.

# Additional context
Add any other context or screenshots about the feature request here.
`;
}

export function issueURL(labels: string, body: string) {
  // https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-an-issue#creating-an-issue-from-a-url-query
  return `https://github.com/Internet-Society-Belgium/isTrust/issues/new?labels=${labels}&body=${encodeURIComponent(body)}`;
}
