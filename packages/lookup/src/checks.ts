import * as blacklist from "./blacklist";
import * as certificate from "./certificate";
import { defineCheck, findings } from "./check";
import * as dnssec from "./dnssec";
import { keys } from "./keys";
import { label_owner } from "./owner/labels";
import * as provider from "./provider";
import { source_error } from "./utils/error";
import * as whois from "./whois";

const some = <T>(value: T | undefined) => (value === undefined ? [] : [value]);

// How long the certificate check may take before it counts as failed: some of
// its sources (crt.sh in particular) have no time limit of their own, and a
// check that never ends would leave the owner's verification pending forever.
export const CERTIFICATE_DEADLINE_MS = 30_000;

// `run`, or a failure once `ms` have passed: `run` gets a signal that aborts
// then, which stops the requests it started.
async function within<T>(
  ms: number,
  run: (signal: AbortSignal) => Promise<T>,
  message: string,
) {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(source_error(message));
  }, ms);
  // Even a source that doesn't listen to the signal can't outlast it.
  const late = new Promise<never>((_, reject) => {
    controller.signal.addEventListener("abort", () => {
      reject(controller.signal.reason as Error);
    });
  });
  try {
    return await Promise.race([run(controller.signal), late]);
  } finally {
    clearTimeout(timer);
  }
}

export const checks = {
  whois: defineCheck({
    id: "whois",
    scope: "effective",
    keys: {
      registration: keys.domain.registration,
      ...keys.owner,
    },
    async run(name, env) {
      const data = await whois.get_data(name, env.cache, env.canBypassCORS);
      return await label_owner(
        findings(
          [keys.domain.registration, data.registrations],
          [keys.owner.individual, data.individuals],
          [keys.owner.organization, data.organizations],
          [keys.owner.country, data.countries],
        ),
        env.cache,
      );
    },
  }),

  certificate: defineCheck({
    id: "certificate",
    scope: "effective",
    keys: keys.owner,
    verifies: true,
    async run(name, env) {
      const data = await within(
        CERTIFICATE_DEADLINE_MS,
        (signal) => certificate.get_data(name, env.canBypassCORS, signal),
        `No certificate answer within ${String(CERTIFICATE_DEADLINE_MS / 1000)} s`,
      );
      return await label_owner(
        findings(
          [keys.owner.individual, data.individuals],
          [keys.owner.organization, data.organizations],
          [keys.owner.country, data.countries],
        ),
        env.cache,
      );
    },
  }),

  dnssec: defineCheck({
    id: "dnssec",
    scope: "absolute",
    keys: {
      dnssec: keys.server.dnssec,
    },
    async run(name, env) {
      const data = await dnssec.get_data(name, env.canBypassCORS);
      return findings([keys.server.dnssec, some(data?.valid)]);
    },
  }),

  blacklist: defineCheck({
    id: "blacklist",
    scope: "absolute",
    keys: {
      blacklist: keys.server.blacklist,
    },
    async run(name) {
      const data = await blacklist.get_data(name);
      return findings([keys.server.blacklist, some(data.blocked)]);
    },
  }),

  provider: defineCheck({
    id: "provider",
    scope: "absolute",
    keys: {
      type: keys.provider.type,
    },
    async run(name, env) {
      const data = await provider.get_data(name, env.cache);
      return findings([keys.provider.type, data.providers]);
    },
  }),
} as const;

// Reads the visits to a domain (ADR-0004), as dates in ISO 8601, and names
// where they come from: the browser, as the visits' source.
export interface VisitReader {
  browser: string;
  // Which browser, when known: shown muted after `browser`.
  detail?: string;
  read: (domain: string) => Promise<string[]>;
}

// The visit history, only where the app has a reader for it: not one of
// `checks`, since not every app can run it.
export const history = (reader: VisitReader) =>
  defineCheck({
    id: "history",
    scope: "effective",
    keys: {
      history: keys.domain.history,
    },
    async run(name) {
      // ISO 8601 dates in UTC sort as text, earliest first.
      const visits = (await reader.read(name)).sort();
      const { browser, detail } = reader;
      const sources = [
        {
          organization: browser,
          ...(detail === undefined ? {} : { detail }),
          links: [],
        },
      ];
      return findings([keys.domain.history, [{ value: visits, sources }]]);
    },
  });
