import type { BrowserContext, Request, Route } from "@playwright/test";
import { doh_answer, is_doh_request } from "./doh";
import { response_key, type Scenario } from "./scenario";

// Every request of the browser context (pages, the extension popup, and its
// service worker) goes through one handler:
// - local pages (the website under test, extension pages) load normally;
// - DoH queries get an answer built from the scenario;
// - recorded responses are replayed;
// - anything else is aborted and reported, so the test fails at the end.
// Nothing reaches the real network.

export const local_url =
  /^(chrome-extension|moz-extension|data|blob):|^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//;

/** A page of the scenario's domain, opened as the active tab. */
export const stub_page = (domain: string) =>
  `<!doctype html><html><head><title>${domain}</title></head><body><h1>${domain}</h1></body></html>`;

export function is_domain_page(request: Request, domain: string): boolean {
  if (!request.isNavigationRequest()) return false;
  const { hostname } = new URL(request.url());
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

/** Answers the requests every flow handles the same way. False for the rest. */
export async function handle_common_request(
  route: Route,
  domain: string,
): Promise<boolean> {
  const request = route.request();
  if (local_url.test(request.url())) {
    await route.continue();
    return true;
  }
  if (is_domain_page(request, domain)) {
    await route.fulfill({ contentType: "text/html", body: stub_page(domain) });
    return true;
  }
  return false;
}

// The certificate check tries its sources in random order and stops at the
// first one with data. Without a seeded Math.random (Firefox extension pages),
// it can call one the recording never reached: that one fails, and the check
// moves on to the recorded source.
const certificate_sources = new Set([
  "crt.sh",
  "api.merklemap.com",
  "api.certspotter.com",
]);

export interface ReplayOptions {
  /** Math.random isn't seeded: an unrecorded certificate source fails instead of being reported. */
  unseeded?: boolean;
}

export interface Network {
  /** Requests that matched nothing: each one is a test failure. */
  unexpected: string[];
}

export async function replay_network(
  context: BrowserContext,
  scenario: Scenario,
  { unseeded = false }: ReplayOptions = {},
): Promise<Network> {
  const network: Network = { unexpected: [] };

  await context.route("**/*", async (route: Route) => {
    if (await handle_common_request(route, scenario.domain)) return;
    const request = route.request();
    const url = request.url();

    // A query the stub can't answer falls through, and is reported below.
    const answer = is_doh_request(request)
      ? doh_answer(request, scenario.dnssec.authenticated, scenario.domain)
      : undefined;
    if (answer !== undefined) {
      await route.fulfill({
        contentType: "application/dns-message",
        body: answer,
      });
      return;
    }

    const recorded = scenario.responses[response_key(request.method(), url)];
    if (recorded?.failed === true) {
      await route.abort("failed");
      return;
    }
    if (recorded !== undefined) {
      await route.fulfill({
        status: recorded.status,
        contentType: recorded.content_type,
        body:
          recorded.base64 === true
            ? Buffer.from(recorded.body, "base64")
            : recorded.body,
        headers: { "access-control-allow-origin": "*" },
      });
      return;
    }

    if (unseeded && certificate_sources.has(new URL(url).hostname)) {
      await route.abort("failed");
      return;
    }

    network.unexpected.push(response_key(request.method(), url));
    await route.abort("blockedbyclient");
  });

  return network;
}
