import * as lookup from "@istrust/lookup";
import { describe, expect, test } from "vitest";
import { Context, fired, RuleId, rules } from ".";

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
const CA_IDENTITY: lookup.OwnerSource = {
  ...CA,
  verification: "identity",
  verifier: "ca",
};
const privacy = { id: "privacy" as const, source: REGISTRY };
const proxy = { id: "proxy" as const, source: REGISTRY };

// One finding each rule fires on and one it stays quiet on. Type checking
// fails until a new rule has its cases.
const CASES: {
  [R in RuleId]: Record<
    "fires" | "quiet",
    Parameters<(typeof rules)[R]["test"]>[0]
  >;
} = {
  "owner.verified-legitimacy": {
    fires: owner("Org", { ...CA, verification: "legitimacy", verifier: "ca" }),
    quiet: owner("Org", { ...CA, verification: "identity", verifier: "ca" }),
  },
  "owner.verified-organization": {
    fires: owner("Org", { ...CA, verification: "identity", verifier: "ca" }),
    quiet: owner("Org", { ...CA, verification: "legitimacy", verifier: "ca" }),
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
  "owner.not-confirmed-organization": {
    fires: owner("Bank X SA", REGISTRY),
    quiet: owner("XYZ Trading Ltd", CA_IDENTITY),
  },
  "owner.not-confirmed-individual": {
    fires: owner("Mallory Doe", REGISTRY),
    quiet: owner("Jane Smith", REGISTRY),
  },
  "domain.registered-6-months": {
    fires: finding(from_now({ months: -1 }).toISOString()),
    quiet: finding(from_now({ months: -9 }).toISOString()),
  },
  "domain.registered-1-year": {
    fires: finding(from_now({ months: -9 }).toISOString()),
    quiet: finding(from_now({ months: -1 }).toISOString()),
  },
  "domain.never-visited": {
    fires: finding<string[]>([]),
    quiet: finding([from_now({}, 0, 1).toISOString()]),
  },
  "domain.first-visit-today": {
    fires: finding([from_now({}, 0, 1).toISOString()]),
    quiet: finding<string[]>([]),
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

// The other findings of the key, for the rules that compare a finding with
// them: a certificate verified the organization "XYZ Trading Ltd" and the
// individual "Jane", "Smith".
const OTHERS: Partial<Record<RuleId, lookup.OwnerFinding<string>[]>> = {
  "owner.not-confirmed-organization": [owner("XYZ Trading Ltd", CA_IDENTITY)],
  "owner.not-confirmed-individual": [
    owner("Jane", CA_IDENTITY),
    owner("Smith", CA_IDENTITY),
  ],
};

const entries = Object.entries(rules) as [RuleId, (typeof rules)[RuleId]][];

// Runs a rule on one finding, among the other findings of its key.
function run(id: RuleId, finding: unknown) {
  const all = [finding, ...(OTHERS[id] ?? [])];
  return rules[id].test(finding as never, CONTEXT, all as never);
}

describe.each(entries)("%s", (id) => {
  test("fires", () => {
    expect(run(id, CASES[id].fires)).not.toBeFalsy();
  });
  test("stays quiet", () => {
    expect(run(id, CASES[id].quiet)).toBe(false);
  });
});

describe("not confirmed", () => {
  const organization = rules["owner.not-confirmed-organization"];
  const individual = rules["owner.not-confirmed-individual"];
  const declared = owner("Bank X SA", REGISTRY);

  test("stays quiet when nothing is verified", () => {
    const other = owner("Bank X", REGISTRY);
    expect(organization.test(declared, CONTEXT, [declared, other])).toBe(false);
  });

  test("stays quiet on the verified finding itself", () => {
    const verified = owner("XYZ Trading Ltd", CA_IDENTITY);
    expect(organization.test(verified, CONTEXT, [declared, verified])).toBe(
      false,
    );
  });

  test("a registry's verification counts", () => {
    const verified = owner("XYZ", {
      ...REGISTRY,
      verification: "identity",
      verifier: "registry",
    });
    expect(organization.test(declared, CONTEXT, [declared, verified])).toBe(
      true,
    );
  });

  test("a verified given name or surname confirms a full name", () => {
    const full = owner("Jane Smith", REGISTRY);
    const given = owner("JANE", CA_IDENTITY);
    expect(individual.test(full, CONTEXT, [full, given])).toBe(false);
  });

  test("a full name is not confirmed by another person's name", () => {
    const full = owner("Jane Smith", REGISTRY);
    const other = owner("Mallory", CA_IDENTITY);
    expect(individual.test(full, CONTEXT, [full, other])).toBe(true);
  });
});

test("a decision reads only a source's verdict or a CA's owner verification", () => {
  const verdicts = [
    lookup.keys.server.blacklist,
    lookup.keys.owner.organization,
    lookup.keys.owner.individual,
  ];
  for (const [, rule] of entries) {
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
  expect(
    rules["owner.verified-legitimacy"].test(registry, CONTEXT, [registry]),
  ).toBe(false);
});

test("an individual verified at any level is verified", () => {
  const rule = rules["owner.verified-individual"];
  const at = (verification: "identity" | "legitimacy") => {
    const jane: lookup.OwnerFinding<string> = {
      value: "Jane",
      sources: [
        { organization: "CA", links: [], verification, verifier: "ca" },
      ],
    };
    return rule.test(jane, CONTEXT, [jane]);
  };
  expect(at("legitimacy")).toBe(true);
  expect(at("identity")).toBe(true);
});

test("every key a rule reads is declared by a check", () => {
  const read = () => Promise.resolve({ value: [], sources: [] });
  const declared = [
    ...Object.values(lookup.checks),
    lookup.history(read),
  ].flatMap((check) => Object.values<lookup.Key<unknown>>(check.keys));
  for (const [, rule] of entries) expect(declared).toContain(rule.reads);
});

test("a registration falls within 6 months, 1 year, or neither", () => {
  const at = (date: Date) => {
    const registration = { value: date.toISOString(), sources: [] };
    return [
      rules["domain.registered-6-months"].test(registration, CONTEXT, [
        registration,
      ]),
      rules["domain.registered-1-year"].test(registration, CONTEXT, [
        registration,
      ]),
    ];
  };
  expect(at(from_now({ months: -6, days: 1 }))).toStrictEqual([true, false]);
  expect(at(from_now({ months: -6, days: -1 }))).toStrictEqual([false, true]);
  expect(at(from_now({ years: -1, days: -1 }))).toStrictEqual([false, false]);
});

test("a first visit is never, today, or neither", () => {
  const at = (...visits: Date[]) => {
    const history = {
      value: visits.map((visit) => visit.toISOString()),
      sources: [],
    };
    return [
      rules["domain.never-visited"].test(history, CONTEXT, [history]),
      rules["domain.first-visit-today"].test(history, CONTEXT, [history]),
    ];
  };
  expect(at()).toStrictEqual([true, false]);
  expect(at(from_now({}, 0, 1))).toStrictEqual([false, true]);
  expect(at(from_now({ days: -1 }, 23, 59))).toStrictEqual([false, false]);
});

describe("fired", () => {
  const whois = lookup.findings(
    [
      lookup.keys.owner.organization,
      [
        {
          value: "Proxy Ltd",
          sources: [{ organization: "RDAP", links: [] }],
          labels: [{ id: "proxy", source: CA }],
        },
      ],
    ],
    [lookup.keys.domain.registration, [{ value: "2000-01-01", sources: [] }]],
  );
  const certificate = lookup.findings([
    lookup.keys.owner.organization,
    [
      {
        value: "PROXY LTD.",
        sources: [{ ...CA, verification: "identity", verifier: "ca" }],
        labels: [{ id: "proxy", source: CA }],
      },
    ],
  ]);

  const { organization } = lookup.keys.owner;

  test("gives the findings the rule fires on, and only those", () => {
    expect(fired("owner.proxy-organization", whois, CONTEXT)).toStrictEqual(
      whois.get(organization),
    );
    expect(fired("domain.registered-1-year", whois, CONTEXT)).toStrictEqual([]);
    expect(fired("server.blacklisted", whois, CONTEXT)).toStrictEqual([]);
  });

  test("gives a finding of two checks once, whichever came first", () => {
    for (const found of [
      lookup.merge(whois, certificate),
      lookup.merge(certificate, whois),
    ]) {
      for (const rule of [
        "owner.verified-organization",
        "owner.proxy-organization",
      ] as const) {
        expect(fired(rule, found, CONTEXT)).toStrictEqual(
          found.get(organization),
        );
        expect(fired(rule, found, CONTEXT)).toHaveLength(1);
      }
    }
  });

  test("compares a finding with the other findings of its key", () => {
    const declared = lookup.findings([
      organization,
      [{ value: "Bank X SA", sources: [{ organization: "RDAP", links: [] }] }],
    ]);
    const verified = lookup.findings([
      organization,
      [{ value: "XYZ Trading Ltd", sources: [CA_IDENTITY] }],
    ]);

    expect(
      fired(
        "owner.not-confirmed-organization",
        lookup.merge(declared, verified),
        CONTEXT,
      ).map(({ value }) => value),
    ).toStrictEqual(["Bank X SA"]);
    expect(
      fired("owner.not-confirmed-organization", declared, CONTEXT),
    ).toStrictEqual([]);
  });
});
