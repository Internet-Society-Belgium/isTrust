import { beforeEach, describe, expect, test, vi } from "vitest";
import { get_data } from ".";
import * as crtsh from "./crtsh";
import * as merkelmap from "./merkelmap";
import * as sslmate from "./sslmate";
import { X509Data } from "./x509/type";

vi.mock("./sslmate", () => ({ get_data: vi.fn() }));
vi.mock("./crtsh", () => ({ get_data: vi.fn() }));
vi.mock("./merkelmap", () => ({ get_data: vi.fn() }));

const calls: string[] = [];

function source(name: string, data: X509Data[]) {
  return (domain: string) => {
    calls.push(`${name}:${domain}`);
    return Promise.resolve(data);
  };
}

// Certspotter serves these unless a test replaces a source.
const ISSUER = { organization: "isTrust Test CA", country: "BE", links: [] };
let certificates: X509Data[] = [];

const DV: X509Data = {
  type: "DV",
  issuer: { organization: "Test CA", links: [] },
};

beforeEach(() => {
  calls.length = 0;
  certificates = [];
  vi.mocked(sslmate.get_data).mockImplementation((domain) => {
    calls.push(`certspotter:${domain}`);
    return Promise.resolve(structuredClone(certificates));
  });
  vi.mocked(crtsh.get_data).mockImplementation(source("crtsh", []));
  vi.mocked(merkelmap.get_data).mockImplementation(source("merkelmap", []));
});

describe("source order", () => {
  test("queries Certspotter, then crt.sh, then MerkleMap", async () => {
    await get_data("example.test", true);
    expect(calls).toStrictEqual([
      "certspotter:example.test",
      "crtsh:example.test",
      "merkelmap:example.test",
    ]);
  });

  test("stops at Certspotter when it has results", async () => {
    vi.mocked(sslmate.get_data).mockImplementation(source("certspotter", [DV]));
    const data = await get_data("example.test", true);
    expect(calls).toStrictEqual(["certspotter:example.test"]);
    expect(data?.types.map(({ value }) => value)).toStrictEqual(["DV"]);
  });

  test("falls back to crt.sh before MerkleMap", async () => {
    vi.mocked(crtsh.get_data).mockImplementation(source("crtsh", [DV]));
    await get_data("example.test", true);
    expect(calls).toStrictEqual([
      "certspotter:example.test",
      "crtsh:example.test",
    ]);
  });

  test("only queries Certspotter without CORS bypass", async () => {
    await get_data("example.test", false);
    expect(calls).toStrictEqual(["certspotter:example.test"]);
  });
});

function individual(value: string) {
  return { value, verified: true, sources: [ISSUER] };
}

describe("individual names", () => {
  test("lists the given name and the surname separately", async () => {
    certificates = [
      {
        type: "IV",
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
      { type: "IV", issuer: ISSUER, individualNames: ["Internet Society"] },
    ];

    const data = await get_data("iv.example.test", true);

    expect(data?.individuals).toStrictEqual([individual("Internet Society")]);
  });

  test("lists a surname only", async () => {
    certificates = [{ type: "IV", issuer: ISSUER, individualNames: ["ISOC"] }];

    const data = await get_data("iv.example.test", true);

    expect(data?.individuals).toStrictEqual([individual("ISOC")]);
  });

  test("lists a shared name once", async () => {
    certificates = [
      {
        type: "IV",
        issuer: ISSUER,
        individualNames: ["Internet Society", "ISOC"],
      },
      {
        type: "IV",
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
        type: "IV",
        issuer: ISSUER,
        individualNames: ["Internet Society", "ISOC"],
      },
      {
        type: "IV",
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
});
