import { beforeEach, expect, test, vi } from "vitest";
import { get_data } from ".";
import { X509Data } from "./x509/type";

// Offline: every source returns the same certificate data, so the result does
// not depend on which source is picked first.
const ISSUER = { organization: "isTrust Test CA", country: "BE", links: [] };

let certificates: X509Data[] = [];
// The sources that can't be read, by name.
let failing: string[] = [];

function source(name: string) {
  return {
    get_data: (_domain: string, signal?: AbortSignal) => {
      signal?.throwIfAborted();
      return failing.includes(name)
        ? Promise.reject(new Error(`${name} failed`))
        : Promise.resolve(structuredClone(certificates));
    },
  };
}

vi.mock("./sslmate", () => source("sslmate"));
vi.mock("./merkelmap", () => source("merkelmap"));
vi.mock("./crtsh", () => source("crtsh"));

beforeEach(() => {
  certificates = [];
  failing = [];
});

const CA_IDENTITY = { ...ISSUER, verification: "identity" };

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

  expect(data.individuals).toStrictEqual([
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

  expect(data.individuals).toStrictEqual([individual("Internet Society")]);
});

test("lists a surname only", async () => {
  certificates = [
    { verification: "identity", issuer: ISSUER, individualNames: ["ISOC"] },
  ];

  const data = await get_data("iv.example.test", true);

  expect(data.individuals).toStrictEqual([individual("ISOC")]);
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

  expect(data.individuals).toStrictEqual([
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

  expect(data.individuals).toStrictEqual([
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

  expect(data.organizations).toStrictEqual([
    {
      value: "Legit",
      sources: [{ ...ISSUER, verification: "legitimacy" }],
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

  expect(data.organizations).toStrictEqual([
    {
      value: "Org",
      sources: [{ ...ISSUER, verification: "legitimacy" }],
    },
  ]);
});

test("a CA's verification carries its certificate's issue date", async () => {
  certificates = [
    {
      verification: "identity",
      issuer: ISSUER,
      organization: "Owner",
      issued: "2024-02-01",
    },
  ];

  const data = await get_data("ov.example.test", true);

  expect(data.organizations).toStrictEqual([
    {
      value: "Owner",
      sources: [{ ...CA_IDENTITY, issued: "2024-02-01" }],
    },
  ]);
});

test("certificates of one CA issued on different days stay apart", async () => {
  certificates = [
    {
      verification: "legitimacy",
      issuer: ISSUER,
      organization: "Owner",
      issued: "2023-05-01",
    },
    {
      verification: "identity",
      issuer: ISSUER,
      organization: "Owner",
      issued: "2024-02-01",
    },
  ];

  const data = await get_data("ov.example.test", true);

  expect(data.organizations).toStrictEqual([
    {
      value: "Owner",
      sources: [
        {
          ...ISSUER,
          verification: "legitimacy",
          issued: "2023-05-01",
        },
        { ...CA_IDENTITY, issued: "2024-02-01" },
      ],
    },
  ]);
});

test("a CA keeps one record: the first certificate's, on crt.sh", async () => {
  const record = (fingerprint: string) => ({
    href: `https://crt.sh/?sha256=${fingerprint}`,
    kind: "record" as const,
  });
  certificates = [
    {
      verification: "legitimacy",
      issuer: { ...ISSUER, links: [record("aa")] },
      organization: "Owner",
    },
    {
      verification: "identity",
      issuer: { ...ISSUER, links: [record("bb")] },
      organization: "Owner",
    },
  ];

  const data = await get_data("ov.example.test", true);

  const ca = { ...ISSUER, verification: "legitimacy", links: [record("aa")] };
  expect(data.organizations).toStrictEqual([{ value: "Owner", sources: [ca] }]);
});

test("fails when no source can be read", async () => {
  failing = ["sslmate", "merkelmap", "crtsh"];

  await expect(get_data("ov.example.test", true)).rejects.toThrow("failed");
});

test("finds no certificate when a source says so, even if others fail", async () => {
  failing = ["merkelmap", "crtsh"];

  await expect(get_data("ov.example.test", true)).resolves.toStrictEqual({
    individuals: [],
    organizations: [],
    countries: [],
  });
});

test("takes the certificates of a source that answers when another fails", async () => {
  failing = ["sslmate", "crtsh"];
  certificates = [
    { verification: "identity", issuer: ISSUER, organization: "Owner" },
  ];

  const data = await get_data("ov.example.test", true);

  expect(data.organizations).toStrictEqual([
    { value: "Owner", sources: [CA_IDENTITY] },
  ]);
});

test("stops at once when aborted", async () => {
  const controller = new AbortController();
  controller.abort(new Error("deadline"));

  await expect(
    get_data("ov.example.test", true, controller.signal),
  ).rejects.toThrow("deadline");
});
