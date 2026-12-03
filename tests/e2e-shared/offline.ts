import {
  expect,
  type BrowserContext,
  type Request,
  type Route,
} from "@playwright/test";
import { doh_answer, is_doh_request } from "./doh";
import { seed_random } from "./random";
import { load_scenario, response_key, type Scenario } from "./scenario";
import { variants, type Variant } from "./variants";

export type { Variant };

/** The domain of the recorded scenario (scenarios/istrust.org.json). */
export const domain = "istrust.org";

// Every request of the browser context (pages, the extension popup, and its
// service worker) goes through one handler:
// - local pages (the website under test, extension pages) load normally;
// - DoH queries get an answer built from the scenario;
// - recorded responses are replayed;
// - anything else is aborted and reported, so the test fails at the end.
// Nothing reaches the real network.

const local_url =
  /^(chrome-extension|moz-extension|data|blob):|^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//;

/** A page of the scenario's domain, opened as the active tab. */
const stub_page = (domain: string) =>
  `<!doctype html><html><head><title>${domain}</title></head><body><h1>${domain}</h1></body></html>`;

function is_domain_page(request: Request, domain: string): boolean {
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

export interface OfflineOptions {
  /** A change to the recorded scenario, see variants.ts. */
  variant?: Variant;
  /**
   * Whether the page's clock and Math.random can be fixed. False for Firefox
   * extension pages, where Playwright's init scripts don't run: an unrecorded
   * certificate source then fails, and the check moves on to the recorded one.
   */
  seedable?: boolean;
}

export interface Network {
  /** Requests that matched nothing: each one is a test failure. */
  unexpected: string[];
  /** Fails the test if any request matched nothing. Call it after the test. */
  verify: () => void;
}

/**
 * Takes `context` offline: every request is answered from the scenario of
 * `domain`, or aborted and listed in `unexpected`.
 */
export async function go_offline(
  context: BrowserContext,
  { variant = "recorded", seedable = true }: OfflineOptions = {},
): Promise<Network> {
  const scenario = variants[variant](load_scenario(domain));
  if (seedable) {
    await context.clock.setFixedTime(new Date(scenario.recorded_at));
    await seed_random(context);
  }
  return await replay_network(context, scenario, !seedable);
}

async function replay_network(
  context: BrowserContext,
  scenario: Scenario,
  unseeded: boolean,
): Promise<Network> {
  const unexpected: string[] = [];
  const network: Network = {
    unexpected,
    verify: () => {
      expect(
        unexpected,
        "requests with no recorded response (run `npm run record:e2e`, or stub them)",
      ).toEqual([]);
    },
  };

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

    unexpected.push(response_key(request.method(), url));
    await route.abort("blockedbyclient");
  });

  return network;
}
