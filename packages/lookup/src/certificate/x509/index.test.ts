import { createHash } from "node:crypto";
import { describe, expect, test } from "vitest";
import { get_data, is_valid_cert, join_values, parse_cert } from ".";
import {
  CA,
  CLIENT_AUTH,
  DV,
  EV,
  EXPIRED,
  IV,
  MULTI_GIVEN_NAME,
} from "./fixtures";

// Base64 DER, as returned by the Certspotter and MerkleMap APIs.
function pem_to_base64(pem: string) {
  return pem.replace(/-----(BEGIN|END) CERTIFICATE-----|\s/g, "");
}

// The CA's record: the certificate on crt.sh, by its SHA-256 fingerprint.
function record(pem: string) {
  const der = Buffer.from(pem_to_base64(pem), "base64");
  const fingerprint = createHash("sha256").update(der).digest("hex");
  return { href: `https://crt.sh/?sha256=${fingerprint}`, kind: "record" };
}

describe("parse_cert", () => {
  test("parses PEM", () => {
    const cert = parse_cert(EV);
    expect(cert.subject).toContain("CN=example.test");
  });

  test("parses base64 DER", () => {
    const cert = parse_cert(pem_to_base64(EV));
    expect(cert.serialNumber).toStrictEqual(parse_cert(EV).serialNumber);
  });

  test("rejects invalid input", () => {
    expect(() => parse_cert("not a certificate")).toThrow();
  });
});

describe("get_data", () => {
  test("EV certificate", async () => {
    expect(await get_data(parse_cert(EV))).toStrictEqual({
      issued: parse_cert(EV).notBefore.toISOString().slice(0, 10),
      verification: "legitimacy",
      issuer: {
        organization: "isTrust Test CA",
        country: "BE",
        links: [
          {
            href: "https://crt.sh/?sha256=0e1ec4ec2412200a540de6aa18cad1c0329b216eb5c99d63118f0351dc7055ef",
            kind: "record",
          },
        ],
      },
      organization: "Example Org (Web)",
      country: "BE",
      incCountry: "BE",
    });
  });

  test("IV certificate", async () => {
    expect(await get_data(parse_cert(IV))).toStrictEqual({
      issued: parse_cert(IV).notBefore.toISOString().slice(0, 10),
      verification: "identity",
      issuer: {
        organization: "isTrust Test CA",
        country: "BE",
        links: [record(IV)],
      },
      individualNames: ["Internet Society", "ISOC"],
      country: "BE",
    });
  });

  test("certificate with several given names", async () => {
    expect(await get_data(parse_cert(MULTI_GIVEN_NAME))).toStrictEqual({
      issued: parse_cert(MULTI_GIVEN_NAME).notBefore.toISOString().slice(0, 10),
      verification: "identity",
      individualNames: [
        "Internet Society Belgium",
        "Internet Society Chapter Belgium",
        "ISOC.be",
      ],
      country: "BE",
    });
  });

  test("DV certificate", async () => {
    expect(await get_data(parse_cert(DV))).toStrictEqual({
      issued: parse_cert(DV).notBefore.toISOString().slice(0, 10),
      issuer: {
        organization: "isTrust Test CA",
        country: "BE",
        links: [record(DV)],
      },
    });
  });
});

describe("join_values", () => {
  test("joins values with one space", () => {
    expect(join_values(["Internet", "Society"])).toBe("Internet Society");
  });

  test("trims each value", () => {
    expect(join_values([" Internet ", "  Society"])).toBe("Internet Society");
  });

  test("ignores blank values", () => {
    expect(join_values(["Internet", "", "  ", "Society"])).toBe(
      "Internet Society",
    );
  });

  test("no values", () => {
    expect(join_values([])).toBeUndefined();
  });

  test("only blank values", () => {
    expect(join_values(["", " "])).toBeUndefined();
  });
});

describe("is_valid_cert", () => {
  test("matches the common name", async () => {
    expect(await is_valid_cert(parse_cert(EV), "example.test")).toBe(true);
  });

  test("matches a SAN name", async () => {
    expect(await is_valid_cert(parse_cert(EV), "www.example.test")).toBe(true);
  });

  test("rejects another domain", async () => {
    expect(await is_valid_cert(parse_cert(EV), "other.test")).toBe(false);
  });

  test("rejects a self-signed certificate", async () => {
    expect(await is_valid_cert(parse_cert(CA), "isTrust Test Root")).toBe(
      false,
    );
  });

  test("rejects a certificate without server authentication", async () => {
    expect(
      await is_valid_cert(parse_cert(CLIENT_AUTH), "client.example.test"),
    ).toBe(false);
  });

  test("rejects an expired certificate", async () => {
    expect(
      await is_valid_cert(parse_cert(EXPIRED), "expired.example.test"),
    ).toBe(false);
  });
});
