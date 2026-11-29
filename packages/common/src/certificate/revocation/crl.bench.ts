import * as x509 from "@peculiar/x509";
import { beforeAll, describe, expect, test } from "vitest";
import {
  make_large_crl,
  make_rsa_ca,
  REVOKED_SERIAL,
} from "../../../vitest.crl";
import { find_entry, parse_crl, verify_crl } from "./crl";

let ca: Awaited<ReturnType<typeof make_rsa_ca>>;

beforeAll(async () => {
  ca = await make_rsa_ca();
});

// 400k entries make about 10 MB, the size of DigiCert's Global G2 CRL.
describe("CRL of 400k entries", () => {
  let raw: Uint8Array<ArrayBuffer>;

  beforeAll(async () => {
    raw = await make_large_crl(ca, 400_000);
    expect(raw.byteLength).toBeGreaterThan(9_000_000);
  });

  test("parse_crl", async ({ bench }) => {
    await bench("parse_crl", () => {
      parse_crl(raw);
    }).run();
  });

  test("find_entry", async ({ bench }) => {
    const crl = parse_crl(raw);
    await bench.compare(
      bench("last serial", () => {
        if (find_entry(crl, REVOKED_SERIAL) === undefined) throw new Error();
      }),
      bench("absent serial", () => {
        if (find_entry(crl, new Uint8Array([0x7f])) !== undefined)
          throw new Error();
      }),
    );
  });

  test("verify_crl", async ({ bench }) => {
    const crl = parse_crl(raw);
    await bench("verify_crl", async () => {
      if (!(await verify_crl(crl, ca.cert))) throw new Error();
    }).run();
  });
});

// Why the scanner exists: the full ASN.1 parse, on a CRL small enough for it.
// asn1js stops at 10k nodes, about 2.5k entries.
describe("CRL of 2k entries", () => {
  let raw: Uint8Array<ArrayBuffer>;

  beforeAll(async () => {
    raw = await make_large_crl(ca, 2_000);
  });

  test("parse_crl and find_entry against X509Crl", async ({ bench }) => {
    await bench.compare(
      bench("parse_crl + find_entry", () => {
        find_entry(parse_crl(raw), REVOKED_SERIAL);
      }),
      bench("X509Crl + findRevoked", () => {
        new x509.X509Crl(raw).findRevoked("0a01");
      }),
    );
  });
});
