import { expect, test } from "vitest";
import { Descriptor, findings, Key, key, merge } from "./check";
import { checks } from "./checks";
import { historyDescriptor } from "./history/descriptor";
import { keys } from "./keys";
import { Finding, Source } from "./type";

const descriptors: Descriptor<Record<string, Key<unknown>>>[] = [
  ...Object.values(checks),
  historyDescriptor,
];

test("key IDs are unique", () => {
  const seen = new Map<string, unknown>();
  for (const { keys: declared } of descriptors) {
    for (const k of Object.values(declared)) {
      // The same key object may be shared (the Owner keys), never the same ID.
      expect([undefined, k]).toContain(seen.get(k.id));
      seen.set(k.id, k);
    }
  }
});

test("each key's subject matches its check's scope", () => {
  for (const { scope, keys: declared } of descriptors) {
    for (const k of Object.values(declared)) {
      expect(
        k.subject === "owner" || k.subject === "domain"
          ? "effective"
          : "absolute",
      ).toBe(scope);
    }
  }
});

test("findings reads values by key", () => {
  const other = key<Finding<string>>()("domain", "other");
  const found = findings([keys.owner.country, [{ value: "BE", sources: [] }]]);

  expect(found.get(keys.owner.country)).toStrictEqual([
    { value: "BE", sources: [] },
  ]);
  expect(found.has(keys.owner.country)).toBe(true);
  expect(found.get(other)).toStrictEqual([]);
  expect(found.has(other)).toBe(false);
});

test("merge combines each key separately, with sources and labels", () => {
  const registry: Source = { organization: "Registry", links: [] };
  const ca: Source = { organization: "CA", links: [] };
  const list: Source = { organization: "List", links: [] };
  const registration = keys.domain.registration;

  const whois = findings(
    [registration, [{ value: "2020-01-01", sources: [registry] }]],
    [
      keys.owner.organization,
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
    [keys.owner.organization, [{ value: "proxy inc", sources: [ca] }]],
    [keys.owner.country, [{ value: "BE", sources: [ca] }]],
  );

  const merged = merge(whois, certificate);

  expect(merged.get(registration)).toStrictEqual([
    { value: "2020-01-01", sources: [registry] },
  ]);
  expect(merged.get(keys.owner.organization)).toStrictEqual([
    {
      value: "Proxy Inc",
      sources: [registry, ca],
      labels: [{ id: "proxy", source: list }],
    },
  ]);
  expect(merged.get(keys.owner.country)).toStrictEqual([
    { value: "BE", sources: [ca] },
  ]);
  expect(whois.get(keys.owner.organization)[0].sources).toStrictEqual([
    registry,
  ]);
});
