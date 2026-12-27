import type { App } from "@/shell/app";

const box = (checked: boolean) => (checked ? "x" : " ");

export function issue_bug(error_message: string, app: App, check?: string) {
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
${error_message}
${check === undefined ? "" : `\n# Check\n${check}\n`}`;
}

export function issue_feature(error_message: string) {
  return `# Is your feature request related to a problem?
${error_message}

# Describe the solution you'd like
A clear and concise description of what you want to happen.

# Describe alternatives you've considered
A clear and concise description of any alternative solutions or features you've considered.

# Additional context
Add any other context or screenshots about the feature request here.
`;
}

export function issue_url(labels: string, body: string) {
  // https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-an-issue#creating-an-issue-from-a-url-query
  return `https://github.com/Internet-Society-Belgium/isTrust/issues/new?labels=${labels}&body=${encodeURIComponent(body)}`;
}
