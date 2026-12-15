import { beforeEach, expect, test, vi } from "vitest";
import { Check, Env, Key, merge } from "./check";
import { checks } from "./checks";
import { keys } from "./keys";
import { test_cache } from "./test_cache";

const CA = { organization: "CA", links: [] };
const REGISTRY = { organization: "Registry", links: [] };
const PROXY = "Domains By Proxy, LLC";
const VISITS = { value: ["2020-01-01T00:00:00.000Z"], sources: [] };

let certificateOrganizations = [{ value: PROXY, sources: [CA] }];

vi.mock("./whois", () => ({
  get_data: () =>
    Promise.resolve({
      registrations: [{ value: "2020-01-01", sources: [REGISTRY] }],
      individuals: [{ value: "Jane", sources: [REGISTRY] }],
      organizations: [{ value: PROXY, sources: [REGISTRY] }],
      countries: [{ value: "BE", sources: [REGISTRY] }],
    }),
}));
vi.mock("./certificate", () => ({
  get_data: () =>
    Promise.resolve({
      individuals: [],
      organizations: certificateOrganizations,
      countries: [{ value: "BE", sources: [CA] }],
    }),
}));
vi.mock("./dnssec", () => ({
  get_data: () =>
    Promise.resolve({ valid: { value: true, sources: [REGISTRY] } }),
}));
vi.mock("./blacklist", () => ({
  get_data: () =>
    Promise.resolve({ blocked: { value: false, sources: [REGISTRY] } }),
}));
vi.mock("./provider", () => ({
  get_data: () =>
    Promise.resolve({ providers: [{ value: "url_shortener", sources: [] }] }),
}));

let env: Env;

beforeEach(() => {
  env = {
    cache: test_cache(["Domains By Proxy"]),
    canBypassCORS: true,
    visits: () => Promise.resolve(VISITS),
  };
  certificateOrganizations = [{ value: PROXY, sources: [CA] }];
});

test.each<Check<Record<string, Key<unknown>>>>(Object.values(checks))(
  "$id writes only the keys it declares",
  async (check) => {
    const found = await check.run("example.test", env);
    const declared = Object.values(check.keys).map(({ id }) => id);

    expect(found.entries().length).toBeGreaterThan(0);
    for (const [k] of found.entries()) {
      expect(declared).toContain(k.id);
    }
  },
);

test("history reads the visits from the browser", async () => {
  const found = await checks.history.run("example.test", env);

  expect(found.get(keys.domain.history)).toStrictEqual([VISITS]);
});

test("history finds nothing without a browser history", async () => {
  const found = await checks.history.run("example.test", {
    ...env,
    visits: "Only in the extension",
  });

  expect(found.has(keys.domain.history)).toBe(false);
});

test("whois labels a proxy organization", async () => {
  const found = await checks.whois.run("example.test", env);

  expect(found.get(keys.owner.organization)[0].labels?.[0].id).toBe("proxy");
});

test("certificate labels a proxy organization", async () => {
  const found = await checks.certificate.run("example.test", env);

  expect(found.get(keys.owner.organization)[0].labels?.[0].id).toBe("proxy");
});

test("a name found only by the certificate keeps its label after merge", async () => {
  certificateOrganizations = [{ value: "Privacy Proxy Ltd", sources: [CA] }];
  env.cache = test_cache(["Privacy Proxy"]);

  const merged = merge(
    await checks.whois.run("example.test", env),
    await checks.certificate.run("example.test", env),
  );

  const organization = merged
    .get(keys.owner.organization)
    .find(({ value }) => value === "Privacy Proxy Ltd");
  expect(organization?.labels?.map(({ id }) => id)).toStrictEqual(["proxy"]);
});

test("a privacy name found only by the certificate keeps its label after merge", async () => {
  certificateOrganizations = [{ value: "REDACTED FOR PRIVACY", sources: [CA] }];

  const merged = merge(
    await checks.whois.run("example.test", env),
    await checks.certificate.run("example.test", env),
  );

  const organization = merged
    .get(keys.owner.organization)
    .find(({ value }) => value === "REDACTED FOR PRIVACY");
  expect(organization?.labels?.map(({ id }) => id)).toStrictEqual(["privacy"]);
});
