import { beforeEach, expect, test, vi } from "vitest";
import { get_data } from ".";
import { X509Data } from "./x509/type";

// Offline: every source returns the same certificate data, so the result does
// not depend on which source is picked first.
const ISSUER = { organization: "isTrust Test CA", country: "BE", links: [] };

let certificates: X509Data[] = [];

function source() {
  return { get_data: () => Promise.resolve(structuredClone(certificates)) };
}

vi.mock("./sslmate", () => source());
vi.mock("./merkelmap", () => source());
vi.mock("./crtsh", () => source());

beforeEach(() => {
  certificates = [];
});

const CA_IDENTITY = { ...ISSUER, verification: "identity", verifier: "ca" };

function individual(value: string) {
  return { value, sources: [CA_IDENTITY] };
}

test("lists the given name and the surname separately", async () => {
  certificates = [
    {
      verification: "identity",
      issuer: ISSUER,
      individualNames: ["Internet Society", "ISOC"],
    },
  ];

  const data = await get_data("iv.example.test", true);

  expect(data?.individuals).toStrictEqual([
    individual("Internet Society"),
    individual("ISOC"),
  ]);
});

test("lists a given name only", async () => {
  certificates = [
    {
      verification: "identity",
      issuer: ISSUER,
      individualNames: ["Internet Society"],
    },
  ];

  const data = await get_data("iv.example.test", true);

  expect(data?.individuals).toStrictEqual([individual("Internet Society")]);
});

test("lists a surname only", async () => {
  certificates = [
    { verification: "identity", issuer: ISSUER, individualNames: ["ISOC"] },
  ];

  const data = await get_data("iv.example.test", true);

  expect(data?.individuals).toStrictEqual([individual("ISOC")]);
});

test("lists a shared name once", async () => {
  certificates = [
    {
      verification: "identity",
      issuer: ISSUER,
      individualNames: ["Internet Society", "ISOC"],
    },
    {
      verification: "identity",
      issuer: ISSUER,
      individualNames: ["Internet Society Belgium", "ISOC"],
    },
  ];

  const data = await get_data("iv.example.test", true);

  expect(data?.individuals).toStrictEqual([
    individual("Internet Society"),
    individual("ISOC"),
    individual("Internet Society Belgium"),
  ]);
});

test("lists the same person once", async () => {
  certificates = [
    {
      verification: "identity",
      issuer: ISSUER,
      individualNames: ["Internet Society", "ISOC"],
    },
    {
      verification: "identity",
      issuer: ISSUER,
      individualNames: ["Internet Society", "ISOC"],
    },
  ];

  const data = await get_data("iv.example.test", true);

  expect(data?.individuals).toStrictEqual([
    individual("Internet Society"),
    individual("ISOC"),
  ]);
});

test("maps the policy to the CA's owner verification", async () => {
  certificates = [
    { issuer: ISSUER, organization: "Declared" },
    { verification: "identity", issuer: ISSUER, organization: "Identity" },
    { verification: "legitimacy", issuer: ISSUER, organization: "Legit" },
  ];

  const data = await get_data("ev.example.test", true);

  expect(data?.organizations).toStrictEqual([
    {
      value: "Legit",
      sources: [{ ...ISSUER, verification: "legitimacy", verifier: "ca" }],
    },
    { value: "Identity", sources: [CA_IDENTITY] },
    { value: "Declared", sources: [ISSUER] },
  ]);
});

test("keeps the strictest verification of a name in several certificates", async () => {
  certificates = [
    { verification: "identity", issuer: ISSUER, organization: "Org" },
    { verification: "legitimacy", issuer: ISSUER, organization: "Org" },
  ];

  const data = await get_data("ev.example.test", true);

  expect(data?.organizations).toStrictEqual([
    {
      value: "Org",
      sources: [{ ...ISSUER, verification: "legitimacy", verifier: "ca" }],
    },
  ]);
});
