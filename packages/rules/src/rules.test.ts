import * as lookup from "@istrust/lookup";
import { describe, expect, test } from "vitest";
import {
  Context,
  findings_fired_on,
  registration,
  RuleId,
  rules,
  standing,
  uncompared,
} from ".";

// The domain was registered on 15 January 2024: a CA's verification counts
// for a certificate issued from 2 days before.
const REGISTERED = new Date("2024-01-15T00:00:00.000Z");
const CONTEXT: Context = { now: new Date(), registered: REGISTERED };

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
const privacy = { id: "privacy" as const };
const proxy = { id: "proxy" as const };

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
  "owner.outdated-organization": {
    fires: owner("Old Shop BV", { ...CA_IDENTITY, issued: "2023-05-01" }),
    quiet: owner("Shop BV", { ...CA_IDENTITY, issued: "2024-02-01" }),
  },
  "owner.outdated-individual": {
    fires: owner("Jane", { ...CA_IDENTITY, issued: "2023-05-01" }),
    quiet: owner("Jane", { ...CA_IDENTITY, issued: "2024-02-01" }),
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

  test("a full name is not confirmed when one verified name is not part of it", () => {
    const full = owner("Jane Smith", REGISTRY);
    const given = owner("JANE", CA_IDENTITY);
    const surname = owner("DOE", CA_IDENTITY);
    expect(individual.test(full, CONTEXT, [full, given, surname])).toBe(true);
  });

  test("a verified full name with a middle name confirms a shorter one", () => {
    const full = owner("Jane Doe", REGISTRY);
    const verified = owner("Jane Marie Doe", CA_IDENTITY);
    expect(individual.test(full, CONTEXT, [full, verified])).toBe(false);
  });

  test("a hyphen separates the words of a name", () => {
    const full = owner("Jean Pierre Dupont", REGISTRY);
    const given = owner("Jean-Pierre", CA_IDENTITY);
    expect(individual.test(full, CONTEXT, [full, given])).toBe(false);
  });

  test("a name without words to compare neither confirms nor differs", () => {
    const full = owner("Jane Doe", REGISTRY);
    const empty = owner("...", CA_IDENTITY);
    expect(individual.test(full, CONTEXT, [full, empty])).toBe(false);
    const declared = owner("...", REGISTRY);
    const verified = owner("Jane Doe", CA_IDENTITY);
    expect(individual.test(declared, CONTEXT, [declared, verified])).toBe(
      false,
    );
  });

  test("names in other scripts are compared", () => {
    const declared = owner("Иван Петров", REGISTRY);
    const same = owner("Иван", CA_IDENTITY);
    const other = owner("Пётр", CA_IDENTITY);
    expect(individual.test(declared, CONTEXT, [declared, same])).toBe(false);
    expect(individual.test(declared, CONTEXT, [declared, other])).toBe(true);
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

test("every key a rule reads is declared by a check", () => {
  const read = { browser: "Firefox", read: () => Promise.resolve([]) };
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

describe("findings_fired_on", () => {
  const whois = lookup.findings(
    [
      lookup.keys.owner.organization,
      [
        {
          value: "Proxy Ltd",
          sources: [{ organization: "RDAP", links: [] }],
          labels: [{ id: "proxy" }],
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
        labels: [{ id: "proxy" }],
      },
    ],
  ]);

  const { organization } = lookup.keys.owner;

  test("gives the findings the rule fires on, and only those", () => {
    expect(
      findings_fired_on("owner.proxy-organization", whois, CONTEXT),
    ).toStrictEqual(whois.get(organization));
    expect(
      findings_fired_on("domain.registered-1-year", whois, CONTEXT),
    ).toStrictEqual([]);
    expect(
      findings_fired_on("server.blacklisted", whois, CONTEXT),
    ).toStrictEqual([]);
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
        expect(findings_fired_on(rule, found, CONTEXT)).toStrictEqual(
          found.get(organization),
        );
        expect(findings_fired_on(rule, found, CONTEXT)).toHaveLength(1);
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
      findings_fired_on(
        "owner.not-confirmed-organization",
        lookup.merge(declared, verified),
        CONTEXT,
      ).map(({ value }) => value),
    ).toStrictEqual(["Bank X SA"]);
    expect(
      findings_fired_on("owner.not-confirmed-organization", declared, CONTEXT),
    ).toStrictEqual([]);
  });
});

describe("verification before the registration", () => {
  const ca = (issued?: string) =>
    owner("Old Shop BV", {
      ...CA_IDENTITY,
      ...(issued === undefined ? {} : { issued }),
    });
  const banner = rules["owner.verified-organization"];

  test("a certificate issued before the registration doesn't verify", () => {
    const old = ca("2023-05-01");
    expect(standing(old, CONTEXT)).toBe("outdated");
    expect(banner.test(old, CONTEXT, [old])).toBe(false);
  });

  test("a certificate dated up to 2 days early still verifies", () => {
    const backdated = ca("2024-01-13T12:00:00.000Z");
    expect(standing(backdated, CONTEXT)).toBe("verified");
    expect(standing(ca("2024-01-12T12:00:00.000Z"), CONTEXT)).toBe("outdated");
  });

  test("the margin counts in days, whatever the registration's time", () => {
    const late = { ...CONTEXT, registered: new Date("2024-01-15T10:00:00Z") };
    expect(standing(ca("2024-01-13"), late)).toBe("verified");
    expect(standing(ca("2024-01-12"), late)).toBe("outdated");
  });

  test("without a registration date, a CA's verification counts", () => {
    const old = ca("2023-05-01");
    const undated = { now: CONTEXT.now };
    expect(standing(old, undated)).toBe("verified");
    expect(banner.test(old, undated, [old])).toBe(true);
  });

  test("without an issue date, a CA's verification counts", () => {
    expect(standing(ca(), CONTEXT)).toBe("verified");
    expect(standing(ca(), { ...CONTEXT, registered: "pending" })).toBe(
      "verified",
    );
  });

  test("a dated verification waits while the registration date may come", () => {
    const pending: Context = { ...CONTEXT, registered: "pending" };
    const recent = ca("2024-02-01");
    expect(standing(recent, pending)).toBe("pending");
    expect(banner.test(recent, pending, [recent])).toBe(false);
    expect(
      rules["owner.outdated-organization"].test(recent, pending, [recent]),
    ).toBe(false);
    const declared = owner("Privacy Protect LLC", REGISTRY);
    expect(
      rules["owner.not-confirmed-organization"].test(declared, pending, [
        declared,
        recent,
      ]),
    ).toBe(false);
  });

  test("a registry's verification doesn't wait", () => {
    const registry = owner("Org", {
      ...REGISTRY,
      verification: "identity",
      verifier: "registry",
    });
    expect(standing(registry, { ...CONTEXT, registered: "pending" })).toBe(
      "verified",
    );
  });

  test("a CA's dated verification is uncompared without a registration date", () => {
    const recent = ca("2024-02-01");
    const undated = { now: CONTEXT.now };
    expect(uncompared(recent, undated)).toBe(true);
    expect(uncompared(recent, CONTEXT)).toBe(false);
    expect(uncompared(ca(), undated)).toBe(false);
  });

  test("a registry's verification has no date to compare", () => {
    const registry = owner("Org", {
      ...REGISTRY,
      verification: "identity",
      verifier: "registry",
    });
    expect(standing(registry, CONTEXT)).toBe("verified");
  });

  test("a declared finding is neither verified nor outdated", () => {
    expect(standing(owner("Org", REGISTRY), CONTEXT)).toBe("declared");
  });

  test("an outdated verification doesn't make another name unconfirmed", () => {
    const declared = owner("Privacy Protect LLC", REGISTRY);
    const old = ca("2023-05-01");
    expect(
      rules["owner.not-confirmed-organization"].test(declared, CONTEXT, [
        declared,
        old,
      ]),
    ).toBe(false);
  });

  test("the earliest registration is the one compared", () => {
    const found = lookup.findings([
      lookup.keys.domain.registration,
      [
        { value: "2024-01-15T00:00:00.000Z", sources: [REGISTRY] },
        { value: "2025-06-01T00:00:00.000Z", sources: [REGISTRY] },
      ],
    ]);
    expect(registration(found)).toStrictEqual(REGISTERED);
    expect(registration(lookup.findings())).toBeUndefined();
  });
});
