import type * as lookup from "@istrust/lookup";
import { expect, test } from "vitest";
import { certificateBanners } from "./certificate";

const CA = { organization: "CA", links: [] };

function owner(
  value: string,
  ...sources: lookup.OwnerSource[]
): lookup.OwnerFinding<string> {
  return { value, sources };
}

const legitimacy = owner("Legit", {
  ...CA,
  verification: "legitimacy",
  verifier: "ca",
});
const identity = owner("Org", {
  ...CA,
  verification: "identity",
  verifier: "ca",
});
const person = owner("Jane", {
  ...CA,
  verification: "identity",
  verifier: "ca",
});

test("one banner per level and field", () => {
  expect(
    certificateBanners([legitimacy, identity], [person]).map((b) => b.banner),
  ).toStrictEqual([
    "legitimacy-organization",
    "identity-organization",
    "identity-individual",
  ]);
});

test("two organizations at the same level give one banner", () => {
  const other = owner("Other", {
    ...CA,
    verification: "identity",
    verifier: "ca",
  });
  expect(certificateBanners([identity, other])).toStrictEqual([
    { banner: "identity-organization", findings: [identity, other] },
  ]);
});

test("a finding counts at its strictest CA level", () => {
  const both = owner(
    "Both",
    { ...CA, verification: "identity", verifier: "ca" },
    { ...CA, organization: "CA 2", verification: "legitimacy", verifier: "ca" },
  );
  expect(certificateBanners([both])).toStrictEqual([
    { banner: "legitimacy-organization", findings: [both] },
  ]);
});

test("no banner without a CA verification", () => {
  const declared = owner("Declared", CA);
  const registry = owner("Registry", {
    ...CA,
    verification: "identity",
    verifier: "registry",
  });
  expect(certificateBanners([declared, registry], [declared])).toStrictEqual(
    [],
  );
  expect(certificateBanners()).toStrictEqual([]);
});
