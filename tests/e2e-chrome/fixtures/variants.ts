import { organization_certificate } from "./certificate";
import { response_key, type Scenario } from "./scenario";

// Variants of a recorded scenario, for the alerts a safe domain never shows.
// Select one with `test.use({ variant: "alerts" })`.

const quad9 = (domain: string) =>
  response_key("GET", `https://api.quad9.net/search/${domain}`);
const rdap = [
  "https://rdap.publicinterestregistry.org/rdap/domain/",
  "https://rdap.gandi.net/domain/",
].map((base) => (domain: string) => response_key("GET", `${base}${domain}`));
const certspotter = (domain: string) =>
  response_key(
    "GET",
    `https://api.certspotter.com/v1/issuances?domain=${domain}&match_wildcards=true&expand=dns_names&expand=cert_der`,
  );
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

type RdapEvent = { eventAction: string; eventDate: string };

// Changes each event the registry and the registrar give (RDAP), into none,
// one or more.
function with_rdap_events(
  scenario: Scenario,
  change: (event: RdapEvent) => RdapEvent[],
): Scenario {
  return rdap.reduce(
    (changed, key) =>
      with_response(changed, key(scenario.domain), (body) => {
        const data = JSON.parse(body) as { events: RdapEvent[] };
        return JSON.stringify({ ...data, events: data.events.flatMap(change) });
      }),
    scenario,
  );
}

export const variants = {
  recorded: (scenario: Scenario) => scenario,

  // The DoH resolvers validate the domain with DNSSEC.
  dnssec: (scenario: Scenario): Scenario => ({
    ...scenario,
    dnssec: { authenticated: true },
  }),

  // Listed as malicious by Quad9, listed as a URL shortener, and without
  // DNSSEC validation.
  alerts: (scenario: Scenario): Scenario => {
    let changed = with_response(scenario, quad9(scenario.domain), (body) =>
      JSON.stringify({ ...(JSON.parse(body) as object), blocked: true }),
    );
    changed = with_response(
      changed,
      url_shorteners,
      (body) => `${body}${scenario.domain}\n`,
    );
    return { ...changed, dnssec: { authenticated: false } };
  },

  // A CA verified the owner: Certspotter gives a certificate that verifies
  // the organization whois declares, issued after the registration.
  verified: async (scenario: Scenario): Promise<Scenario> => {
    const not_before = "2026-10-02T00:00:00Z";
    const not_after = "2027-10-02T00:00:00Z";
    const cert_der = await organization_certificate({
      domain: scenario.domain,
      organization: "Internet Society Chapter Belgium vzw/asbl",
      not_before: new Date(not_before),
      not_after: new Date(not_after),
    });
    const issuance = {
      dns_names: [scenario.domain],
      not_before,
      not_after,
      revoked: false,
      cert_der,
    };
    return with_response(scenario, certspotter(scenario.domain), () =>
      JSON.stringify([issuance]),
    );
  },

  // Registered again after a CA verified its owner: as `verified`, with a
  // registration date from the registry and the registrar a month after the
  // certificate.
  reregistered: async (scenario: Scenario): Promise<Scenario> => {
    const registration = "2026-11-01T00:00:00Z";
    return with_rdap_events(await variants.verified(scenario), (event) =>
      event.eventAction === "registration"
        ? [{ ...event, eventDate: registration }]
        : [event],
    );
  },

  // A CA verified the owner, and whois gives no registration date: as
  // `verified`, without the registry's and the registrar's registration.
  undated: async (scenario: Scenario): Promise<Scenario> =>
    with_rdap_events(await variants.verified(scenario), (event) =>
      event.eventAction === "registration" ? [] : [event],
    ),
} satisfies Record<
  string,
  (scenario: Scenario) => Scenario | Promise<Scenario>
>;

export type Variant = keyof typeof variants;
