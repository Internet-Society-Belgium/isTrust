import { expect, test } from "vitest";
import { Descriptor, findings, Key, key, merge } from "./check";
import { CHECKS } from "./checks";
import { historyDescriptor } from "./history/keys";
import { OWNER } from "./owner/keys";
import { Finding, Source } from "./type";

const descriptors: Descriptor<Record<string, Key<unknown>>>[] = [
  ...Object.values(CHECKS),
  historyDescriptor,
];

test("key IDs are unique", () => {
  const keys = new Map<string, unknown>();
  for (const { keys: declared } of descriptors) {
    for (const k of Object.values(declared)) {
      // The same key object may be shared (the Owner keys), never the same ID.
      expect([undefined, k]).toContain(keys.get(k.id));
      keys.set(k.id, k);
    }
  }
});

test("each key's subject matches its check's scope", () => {
  for (const { scope, keys } of descriptors) {
    for (const k of Object.values(keys)) {
      expect(
        k.subject === "owner" || k.subject === "domain"
          ? "effective"
          : "absolute",
      ).toBe(scope);
    }
  }
});

test("findings reads values by key", () => {
  const other = key<Finding<string>, "domain">("domain.other", "domain");
  const found = findings([OWNER.country, [{ value: "BE", sources: [] }]]);

  expect(found.get(OWNER.country)).toStrictEqual([
    { value: "BE", sources: [] },
  ]);
  expect(found.has(OWNER.country)).toBe(true);
  expect(found.get(other)).toStrictEqual([]);
  expect(found.has(other)).toBe(false);
});

test("merge combines each key separately, with sources and labels", () => {
  const registry: Source = { organization: "Registry", links: [] };
  const ca: Source = { organization: "CA", links: [] };
  const list: Source = { organization: "List", links: [] };
  const registration = key<Finding<string>, "domain">(
    "domain.registration",
    "domain",
  );

  const whois = findings(
    [registration, [{ value: "2020-01-01", sources: [registry] }]],
    [
      OWNER.organization,
      [
        {
          value: "Proxy Inc",
          sources: [registry],
          labels: [{ id: "proxy", source: list }],
        },
      ],
    ],
  );
  const certificate = findings(
    [OWNER.organization, [{ value: "proxy inc", sources: [ca] }]],
    [OWNER.country, [{ value: "BE", sources: [ca] }]],
  );

  const merged = merge(whois, certificate);

  expect(merged.get(registration)).toStrictEqual([
    { value: "2020-01-01", sources: [registry] },
  ]);
  expect(merged.get(OWNER.organization)).toStrictEqual([
    {
      value: "Proxy Inc",
      sources: [registry, ca],
      labels: [{ id: "proxy", source: list }],
    },
  ]);
  expect(merged.get(OWNER.country)).toStrictEqual([
    { value: "BE", sources: [ca] },
  ]);
  expect(whois.get(OWNER.organization)[0].sources).toStrictEqual([registry]);
});
