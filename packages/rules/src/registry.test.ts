import * as lookup from "@istrust/lookup";
import { describe, expect, test } from "vitest";
import { evaluate, RuleId, RULES } from ".";
import { CASES_CONTEXT } from "./registry";

const rules = Object.entries(RULES) as [RuleId, (typeof RULES)[RuleId]][];

describe.each(rules)("%s", (_, rule) => {
  test("fires", () => {
    expect(rule.test(rule.cases.fires as never, CASES_CONTEXT)).not.toBeFalsy();
  });
  test("stays quiet", () => {
    expect(rule.test(rule.cases.quiet as never, CASES_CONTEXT)).toBe(false);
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
  expect(
    RULES["owner.verified-organization"].test(registry, CASES_CONTEXT),
  ).toBe(false);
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
      CASES_CONTEXT,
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
    rule.test({ value: date.toISOString(), sources: [] }, CASES_CONTEXT);
  expect(at(new Date(2025, 11, 16))).toStrictEqual({ within: "6-months" });
  expect(at(new Date(2025, 11, 14))).toStrictEqual({ within: "1-year" });
  expect(at(new Date(2025, 5, 14))).toBe(false);
});

test("a first visit is never, today, or neither", () => {
  const rule = RULES["domain.first-visit"];
  const at = (...visits: Date[]) =>
    rule.test(
      { value: visits.map((visit) => visit.toISOString()), sources: [] },
      CASES_CONTEXT,
    );
  expect(at()).toStrictEqual({ when: "never" });
  expect(at(new Date(2026, 5, 15, 0, 1))).toStrictEqual({ when: "today" });
  expect(at(new Date(2026, 5, 14, 23, 59))).toBe(false);
});

describe("evaluate", () => {
  const CA = { organization: "CA", links: [] };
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
    expect(evaluate(whois, CASES_CONTEXT)).toStrictEqual([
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
      evaluate(found, CASES_CONTEXT).map((statement) => statement.id);
    expect(ids(lookup.merge(whois, certificate))).toStrictEqual([
      "owner.verified-organization|owner.organization|proxy ltd",
      ...ids(whois),
    ]);
    expect(ids(lookup.merge(certificate, whois))).toStrictEqual(
      ids(lookup.merge(whois, certificate)),
    );
  });
});
