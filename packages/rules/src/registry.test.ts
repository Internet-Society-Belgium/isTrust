import * as lookup from "@istrust/lookup";
import { describe, expect, test } from "vitest";
import { Context, evaluate, RuleId, RULES } from ".";

const CONTEXT: Context = { now: new Date() };

// A local date moved from `now` by whole years, months and days, the way the
// rules count them, at `now`'s time unless `hours` and `minutes` are given.
function from_now(
  { years = 0, months = 0, days = 0 },
  hours?: number,
  minutes?: number,
) {
  const { now } = CONTEXT;
  return new Date(
    now.getFullYear() + years,
    now.getMonth() + months,
    now.getDate() + days,
    hours ?? now.getHours(),
    minutes ?? now.getMinutes(),
  );
}

const CA = { organization: "CA", links: [] };
const REGISTRY = { organization: "Registry", links: [] };
const owner = (value: string, ...sources: lookup.OwnerSource[]) => ({
  value,
  sources,
});
const finding = <T>(value: T) => ({ value, sources: [REGISTRY] });
const privacy = { id: "privacy" as const, source: REGISTRY };
const proxy = { id: "proxy" as const, source: REGISTRY };

// One finding each rule fires on and one it stays quiet on. Type checking
// fails until a new rule has its cases.
const CASES: {
  [R in RuleId]: Record<
    "fires" | "quiet",
    Parameters<(typeof RULES)[R]["test"]>[0]
  >;
} = {
  "owner.verified-organization": {
    fires: owner("Org", { ...CA, verification: "legitimacy", verifier: "ca" }),
    quiet: owner("Org", {
      ...REGISTRY,
      verification: "identity",
      verifier: "registry",
    }),
  },
  "owner.verified-individual": {
    fires: owner("Jane", { ...CA, verification: "identity", verifier: "ca" }),
    quiet: owner("Jane", REGISTRY),
  },
  "owner.privacy-organization": {
    fires: { ...owner("Privacy Ltd", REGISTRY), labels: [privacy] },
    quiet: { ...owner("Org", REGISTRY), labels: [proxy] },
  },
  "owner.proxy-organization": {
    fires: { ...owner("Proxy Ltd", REGISTRY), labels: [proxy] },
    quiet: { ...owner("Org", REGISTRY), labels: [privacy] },
  },
  "owner.proxy-individual": {
    fires: { ...owner("Proxy", REGISTRY), labels: [proxy] },
    quiet: owner("Jane", REGISTRY),
  },
  "domain.registered-recently": {
    fires: finding(from_now({ months: -1 }).toISOString()),
    quiet: finding(from_now({ years: -10 }).toISOString()),
  },
  "domain.first-visit": {
    fires: finding<string[]>([]),
    quiet: finding([from_now({ months: -6 }).toISOString()]),
  },
  "domain.not-enough-history": {
    fires: finding([from_now({}, 0, 1).toISOString()]),
    quiet: finding([from_now({ days: -1 }, 23, 59).toISOString()]),
  },
  "server.blacklisted": { fires: finding(true), quiet: finding(false) },
  "provider.url-shortener": {
    fires: finding<lookup.ProviderType>("url_shortener"),
    quiet: finding<lookup.ProviderType>("disposable_email"),
  },
  "provider.disposable-email": {
    fires: finding<lookup.ProviderType>("disposable_email"),
    quiet: finding<lookup.ProviderType>("url_shortener"),
  },
};

const rules = Object.entries(RULES) as [RuleId, (typeof RULES)[RuleId]][];

describe.each(rules)("%s", (id, rule) => {
  test("fires", () => {
    expect(rule.test(CASES[id].fires as never, CONTEXT)).not.toBeFalsy();
  });
  test("stays quiet", () => {
    expect(rule.test(CASES[id].quiet as never, CONTEXT)).toBe(false);
  });
});

test("a decision reads only a source's verdict or a CA's owner verification", () => {
  const verdicts = [
    lookup.CHECKS.blacklist.keys.blacklist,
    lookup.OWNER.organization,
    lookup.OWNER.individual,
  ];
  for (const [, rule] of rules) {
    if (rule.category === "decision") expect(verdicts).toContain(rule.reads);
  }
  // A registry's verification is not a CA's.
  const registry = {
    value: "Org",
    sources: [
      {
        organization: "Registry",
        links: [],
        verification: "legitimacy" as const,
        verifier: "registry" as const,
      },
    ],
  };
  expect(RULES["owner.verified-organization"].test(registry, CONTEXT)).toBe(
    false,
  );
});

test("a verified individual has no level, so one banner shows them all", () => {
  const rule = RULES["owner.verified-individual"];
  const at = (verification: "identity" | "legitimacy") =>
    rule.test(
      {
        value: "Jane",
        sources: [
          { organization: "CA", links: [], verification, verifier: "ca" },
        ],
      },
      CONTEXT,
    );
  expect(at("legitimacy")).toStrictEqual({});
  expect(at("identity")).toStrictEqual({});
});

test("every key a rule reads is declared by a check", () => {
  const declared = [
    ...Object.values(lookup.CHECKS).flatMap((check) =>
      Object.values<lookup.Key<unknown>>(check.keys),
    ),
    ...Object.values(lookup.historyDescriptor.keys),
  ];
  for (const [, rule] of rules) expect(declared).toContain(rule.reads);
});

test("a registration gives the period it falls within", () => {
  const rule = RULES["domain.registered-recently"];
  const at = (date: Date) =>
    rule.test({ value: date.toISOString(), sources: [] }, CONTEXT);
  expect(at(from_now({ months: -6, days: 1 }))).toStrictEqual({
    within: "6-months",
  });
  expect(at(from_now({ months: -6, days: -1 }))).toStrictEqual({
    within: "1-year",
  });
  expect(at(from_now({ years: -1, days: -1 }))).toBe(false);
});

test("a first visit is never, today, or neither", () => {
  const rule = RULES["domain.first-visit"];
  const at = (...visits: Date[]) =>
    rule.test(
      { value: visits.map((visit) => visit.toISOString()), sources: [] },
      CONTEXT,
    );
  expect(at()).toStrictEqual({ when: "never" });
  expect(at(from_now({}, 0, 1))).toStrictEqual({ when: "today" });
  expect(at(from_now({ days: -1 }, 23, 59))).toBe(false);
});

describe("evaluate", () => {
  const whois = lookup.findings(
    [
      lookup.OWNER.organization,
      [
        {
          value: "Proxy Ltd",
          sources: [{ organization: "RDAP", links: [] }],
          labels: [{ id: "proxy", source: CA }],
        },
      ],
    ],
    [
      lookup.CHECKS.whois.keys.registration,
      [{ value: "2000-01-01", sources: [] }],
    ],
  );
  const certificate = lookup.findings([
    lookup.OWNER.organization,
    [
      {
        value: "PROXY LTD.",
        sources: [{ ...CA, verification: "identity", verifier: "ca" }],
        labels: [{ id: "proxy", source: CA }],
      },
    ],
  ]);

  test("gives one statement per rule and finding that fires", () => {
    expect(evaluate(whois, CONTEXT)).toStrictEqual([
      {
        id: "owner.proxy-organization|owner.organization|proxy ltd",
        rule: "owner.proxy-organization",
        params: {},
        key: lookup.OWNER.organization,
        value: "Proxy Ltd",
        finding: whois.get(lookup.OWNER.organization)[0],
      },
    ]);
  });

  test("keeps statement IDs when a second check's findings are merged in", () => {
    const ids = (found: lookup.Findings) =>
      evaluate(found, CONTEXT).map((statement) => statement.id);
    expect(ids(lookup.merge(whois, certificate))).toStrictEqual([
      "owner.verified-organization|owner.organization|proxy ltd",
      ...ids(whois),
    ]);
    expect(ids(lookup.merge(certificate, whois))).toStrictEqual(
      ids(lookup.merge(whois, certificate)),
    );
  });
});
