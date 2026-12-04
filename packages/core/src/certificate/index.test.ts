import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { get_data } from ".";
import { memory_cache } from "../../vitest.cache";
import * as crtsh from "./crtsh";
import * as merkelmap from "./merkelmap";
import * as sslmate from "./sslmate";
import { X509Data } from "./x509/type";

vi.mock("./sslmate", () => ({
  get_data: vi.fn(),
  SOURCE: { organization: "SSLMate", links: [] },
}));
vi.mock("./crtsh", () => ({ get_data: vi.fn() }));
vi.mock("./merkelmap", () => ({ get_data: vi.fn() }));

// The sources are mocked, so the cache is never read or written.
const cache = memory_cache();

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
  // Equal keys keep the list order: Certspotter, MerkleMap, crt.sh.
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("source order", () => {
  test("queries the sources in a random order", async () => {
    vi.mocked(Math.random)
      .mockReturnValueOnce(0.9)
      .mockReturnValueOnce(0.1)
      .mockReturnValueOnce(0.5);
    await get_data("example.test", cache, true);
    expect(calls).toStrictEqual([
      "merkelmap:example.test",
      "crtsh:example.test",
      "certspotter:example.test",
    ]);
  });

  test("stops at the first source with results", async () => {
    vi.mocked(sslmate.get_data).mockImplementation(source("certspotter", [DV]));
    const data = await get_data("example.test", cache, true);
    expect(calls).toStrictEqual(["certspotter:example.test"]);
    expect(data?.types.map(({ value }) => value)).toStrictEqual(["DV"]);
  });

  test("falls back to the next source", async () => {
    vi.mocked(merkelmap.get_data).mockImplementation(source("merkelmap", [DV]));
    await get_data("example.test", cache, true);
    expect(calls).toStrictEqual([
      "certspotter:example.test",
      "merkelmap:example.test",
    ]);
  });

  test("keeps an OV whose revocation is unknown, as verified", async () => {
    // The CA vouched for it: only a revocation it published undoes that.
    const OV: X509Data = {
      type: "OV",
      revocation: { status: "unknown" },
      organization: "Example Org",
      issuer: { organization: "Test CA", links: [] },
    };
    vi.mocked(crtsh.get_data).mockImplementation(source("crtsh", [OV]));
    const data = await get_data("example.test", cache, true);
    expect(data?.types).toStrictEqual([
      {
        value: "OV",
        verified: true,
        sources: [{ organization: "Test CA", links: [] }],
      },
    ]);
    expect(data?.organizations).toStrictEqual([
      {
        value: "Example Org",
        verified: true,
        sources: [{ organization: "Test CA", links: [] }],
      },
    ]);
  });

  test("drops a revoked certificate and falls back", async () => {
    const revoked: X509Data = {
      type: "EV",
      revocation: { status: "revoked", reason: "superseded" },
      organization: "Revoked Org",
      issuer: { organization: "Test CA", links: [] },
    };
    vi.mocked(merkelmap.get_data).mockImplementation(
      source("merkelmap", [revoked]),
    );
    vi.mocked(crtsh.get_data).mockImplementation(
      source("crtsh", [{ ...DV, revocation: { status: "good" } }]),
    );
    const data = await get_data("example.test", cache, true);
    expect(calls).toStrictEqual([
      "certspotter:example.test",
      "merkelmap:example.test",
      "crtsh:example.test",
    ]);
    expect(data?.organizations).toStrictEqual([]);
    expect(data?.types.map(({ value }) => value)).toStrictEqual(["DV"]);
  });

  test("reports why a certificate was revoked, once across sources", async () => {
    const issuer = { organization: "Test CA", links: [] };
    const revocation = {
      reason: "keyCompromise" as const,
      date: "2026-01-02T03:04:05.000Z",
    };
    const revoked: X509Data = {
      type: "OV",
      serialNumber: "0a01",
      revocation: { status: "revoked", ...revocation },
      issuer,
    };
    vi.mocked(merkelmap.get_data).mockImplementation(
      source("merkelmap", [
        revoked,
        // Revoked, but without a date: reported without one.
        {
          type: "DV",
          serialNumber: "0a02",
          revocation: { status: "revoked", reason: "keyCompromise" },
          issuer,
        },
        // No issuer to vouch for it: not reported.
        {
          type: "DV",
          serialNumber: "0a03",
          revocation: { status: "revoked", reason: "keyCompromise" },
        },
      ]),
    );
    // crt.sh comes next and reports the same certificate again.
    vi.mocked(crtsh.get_data).mockImplementation(
      source("crtsh", [revoked, { ...DV, revocation: { status: "good" } }]),
    );
    const data = await get_data("example.test", cache, true);
    expect(data?.revocations).toStrictEqual([
      { value: revocation, verified: true, sources: [issuer] },
      { value: { reason: "keyCompromise" }, verified: true, sources: [issuer] },
    ]);
    expect(data?.types.map(({ value }) => value)).toStrictEqual(["DV"]);
  });

  test("returns the revocations when every certificate is revoked", async () => {
    const issuer = { organization: "Test CA", links: [] };
    const revocation = {
      reason: "privilegeWithdrawn" as const,
      date: "2026-01-02T03:04:05.000Z",
    };
    certificates = [
      { type: "OV", revocation: { status: "revoked", ...revocation }, issuer },
    ];
    const data = await get_data("example.test", cache, false);
    expect(data).toStrictEqual({
      types: [],
      individuals: [],
      organizations: [],
      countries: [],
      // Certspotter reported it, not the CA's CRL.
      revocations: [
        { value: revocation, verified: true, sources: [sslmate.SOURCE] },
      ],
    });
  });

  test("keeps the sources of each value apart", async () => {
    const issuerA = { organization: "CA A", links: [] };
    const issuerB = { organization: "CA B", links: [] };
    certificates = [
      {
        type: "OV",
        revocation: { status: "good" },
        organization: "Org A",
        issuer: issuerA,
      },
      {
        type: "OV",
        revocation: { status: "good" },
        organization: "Org B",
        issuer: issuerB,
      },
    ];
    const data = await get_data("example.test", cache, true);
    expect(data?.types[0]?.sources).toStrictEqual([issuerA, issuerB]);
    expect(data?.organizations).toStrictEqual([
      { value: "Org A", verified: true, sources: [issuerA] },
      { value: "Org B", verified: true, sources: [issuerB] },
    ]);
  });

  test("only queries Certspotter without CORS bypass", async () => {
    await get_data("example.test", cache, false);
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
        revocation: { status: "good" },
        issuer: ISSUER,
        individualNames: ["Internet Society", "ISOC"],
      },
    ];

    const data = await get_data("iv.example.test", cache, true);

    expect(data?.individuals).toStrictEqual([
      individual("Internet Society"),
      individual("ISOC"),
    ]);
  });

  test("lists a given name only", async () => {
    certificates = [
      {
        type: "IV",
        revocation: { status: "good" },
        issuer: ISSUER,
        individualNames: ["Internet Society"],
      },
    ];

    const data = await get_data("iv.example.test", cache, true);

    expect(data?.individuals).toStrictEqual([individual("Internet Society")]);
  });

  test("lists a surname only", async () => {
    certificates = [
      {
        type: "IV",
        revocation: { status: "good" },
        issuer: ISSUER,
        individualNames: ["ISOC"],
      },
    ];

    const data = await get_data("iv.example.test", cache, true);

    expect(data?.individuals).toStrictEqual([individual("ISOC")]);
  });

  test("lists a shared name once", async () => {
    certificates = [
      {
        type: "IV",
        revocation: { status: "good" },
        issuer: ISSUER,
        individualNames: ["Internet Society", "ISOC"],
      },
      {
        type: "IV",
        revocation: { status: "good" },
        issuer: ISSUER,
        individualNames: ["Internet Society Belgium", "ISOC"],
      },
    ];

    const data = await get_data("iv.example.test", cache, true);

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
        revocation: { status: "good" },
        issuer: ISSUER,
        individualNames: ["Internet Society", "ISOC"],
      },
      {
        type: "IV",
        revocation: { status: "good" },
        issuer: ISSUER,
        individualNames: ["Internet Society", "ISOC"],
      },
    ];

    const data = await get_data("iv.example.test", cache, true);

    expect(data?.individuals).toStrictEqual([
      individual("Internet Society"),
      individual("ISOC"),
    ]);
  });
});
