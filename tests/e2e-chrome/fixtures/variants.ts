import { response_key, type Scenario } from "./scenario";

// Variants of a recorded scenario, for the alerts a safe domain never shows.
// Select one with `test.use({ variant: "alerts" })`.

const quad9 = (domain: string) =>
  response_key("GET", `https://api.quad9.net/search/${domain}`);
const certspotter = (domain: string) =>
  response_key(
    "GET",
    `https://api.certspotter.com/v1/issuances?domain=${domain}&match_wildcards=true&expand=dns_names&expand=cert_der&expand=revocation`,
  );
// When the alerts variant says a certificate was revoked.
export const REVOKED_AT = "2026-01-02T03:04:05Z";
const url_shorteners = response_key(
  "GET",
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/urlshortener-onlydomains.txt",
);

function with_response(
  scenario: Scenario,
  key: string,
  change: (body: string) => string,
): Scenario {
  const recorded = scenario.responses[key];
  if (recorded === undefined) {
    throw new Error(
      `No recorded response for ${key}: record the scenario again`,
    );
  }
  if (recorded.failed === true) {
    throw new Error(
      `${key} failed when it was recorded, so it has no body to change: record the scenario again (npm run record:e2e)`,
    );
  }
  return {
    ...scenario,
    responses: {
      ...scenario.responses,
      [key]: { ...recorded, body: change(recorded.body) },
    },
  };
}

export const variants = {
  recorded: (scenario: Scenario) => scenario,

  // The DoH resolvers validate the domain with DNSSEC.
  dnssec: (scenario: Scenario): Scenario => ({
    ...scenario,
    dnssec: { authenticated: true },
  }),

  // Listed as malicious by Quad9, listed as a URL shortener, without DNSSEC
  // validation, and with a certificate revoked for a key compromise.
  alerts: (scenario: Scenario): Scenario => {
    let changed = with_response(scenario, quad9(scenario.domain), (body) =>
      JSON.stringify({ ...(JSON.parse(body) as object), blocked: true }),
    );
    changed = with_response(changed, certspotter(scenario.domain), (body) => {
      const issuances = JSON.parse(body) as object[];
      const revoked = {
        ...issuances[0],
        revoked: true,
        revocation: { time: REVOKED_AT, reason: 1, checked_at: REVOKED_AT },
      };
      return JSON.stringify([...issuances, revoked]);
    });
    changed = with_response(
      changed,
      url_shorteners,
      (body) => `${body}${scenario.domain}\n`,
    );
    return { ...changed, dnssec: { authenticated: false } };
  },
} satisfies Record<string, (scenario: Scenario) => Scenario>;

export type Variant = keyof typeof variants;
