/* global window */
import { isServer } from "solid-js/web";

// `check`, when known, is the check that failed.
export function issueBug(errorMessage: string, check?: string) {
  const hostname = isServer ? undefined : window.location.hostname;
  const protocol = isServer ? undefined : window.location.protocol;

  return `# Scope
Where did the error happened

- [${hostname !== undefined && hostname.endsWith("istrust.org") ? "x" : " "}] istrust.org
- [ ] webextension
    - [${protocol === "chrome-extension:" ? "x" : " "}] chrome
    - [${protocol === "moz-extension:" ? "x" : " "}] firefox
    - [ ] safari
    - [${protocol === "edge-extension:" ? "x" : " "}] edge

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
