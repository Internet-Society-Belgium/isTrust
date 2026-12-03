import { Cache, Finding, improve_findings, Source } from "../type";
import * as crtsh from "./crtsh";
import * as merkelmap from "./merkelmap";
import { Revocation } from "./revocation/type";
import * as sslmate from "./sslmate";
import { CertificateData, CertificateType } from "./type";
import { X509Data } from "./x509/type";

// Queried in a random order, so no single source sees every domain looked up.
// The first source with results wins. crt.sh and MerkleMap are only reachable
// from the extension. Certspotter reports revoked certificates, the others'
// are checked against the CRL of their CA (see x509.get_checked_data), which
// is then the source of the revocation.
const DATA_SOURCE: {
  get: (domain: string, cache: Cache) => Promise<X509Data[]>;
  cors: boolean;
  revocationSource?: Source;
}[] = [
  {
    get: sslmate.get_data,
    cors: false,
    revocationSource: sslmate.SOURCE,
  },
  {
    get: merkelmap.get_data,
    cors: true,
  },
  {
    get: crtsh.get_data,
    cors: true,
  },
];

export async function get_data(
  domain: string,
  cache: Cache,
  canBypassCORS: boolean,
) {
  const certificateData: CertificateData = {
    types: [],
    individuals: [],
    organizations: [],
    countries: [],
    revocations: [],
  };

  const dataSources = DATA_SOURCE.filter(({ cors }) =>
    canBypassCORS ? true : !cors,
  )
    .map((value) => ({
      value,
      sort: Math.random(),
    }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ value }) => value);

  // A source tried after one with only revoked certificates can report the
  // same certificates again.
  const reported = new Set<string>();

  // shortcut: the first source with a certificate the CA didn't revoke ends the
  // loop, so a revocation only another source reports can show on one lookup
  // and not the next. Querying every source would undo the random order's
  // privacy; upgrade if revocations need to be complete.
  for (const dataSource of dataSources) {
    const found = await dataSource.get(domain, cache);

    report_revocations(
      found,
      dataSource.revocationSource,
      reported,
      certificateData.revocations,
    );

    // Revoked certificates say nothing about the owner: drop them.
    const x509sData = found.filter(
      ({ revocation }) => revocation?.status !== "revoked",
    );

    if (x509sData.length === 0) continue;

    x509sData.sort(
      (a, b) => certificate_type_score(b.type) - certificate_type_score(a.type),
    );

    for (const x509Data of x509sData) {
      // The certificate authority vouched for every value of a certificate it
      // didn't revoke, even when its CRL couldn't be checked. A new array each
      // time: improve_findings adds to it in place.
      const verification = () => ({
        verified: true,
        sources: x509Data.issuer !== undefined ? [x509Data.issuer] : [],
      });

      const improvedTypes = improve_findings(certificateData.types, {
        value: x509Data.type,
        ...verification(),
      });
      if (improvedTypes.length > 0) {
        certificateData.types = improvedTypes;
      }

      for (const individualName of x509Data.individualNames ?? []) {
        const improvedIndividuals = improve_findings(
          certificateData.individuals,
          {
            value: individualName,
            ...verification(),
          },
        );
        if (improvedIndividuals.length > 0) {
          certificateData.individuals = improvedIndividuals;
        }
      }

      if (x509Data.country !== undefined) {
        const improvedCountries = improve_findings(certificateData.countries, {
          value: x509Data.country,
          ...verification(),
        });
        if (improvedCountries.length > 0) {
          certificateData.countries = improvedCountries;
        }
      }

      if (x509Data.organization !== undefined) {
        const improvedOrganizations = improve_findings(
          certificateData.organizations,
          {
            value: x509Data.organization,
            ...verification(),
          },
        );
        if (improvedOrganizations.length > 0) {
          certificateData.organizations = improvedOrganizations;
        }
      }

      if (x509Data.incCountry !== undefined) {
        const improvedCountries = improve_findings(certificateData.countries, {
          value: x509Data.incCountry,
          ...verification(),
        });
        if (improvedCountries.length > 0) {
          certificateData.countries = improvedCountries;
        }
      }
    }

    return certificateData;
  }

  if (certificateData.revocations.length > 0) return certificateData;
}

// Adds the certificates their CA revoked to revocations, once each.
function report_revocations(
  found: X509Data[],
  revocationSource: Source | undefined,
  reported: Set<string>,
  revocations: Finding<Revocation>[],
) {
  for (const { revocation, issuer, serialNumber } of found) {
    if (revocation?.status !== "revoked") continue;
    const source = revocationSource ?? issuer;
    if (source === undefined) continue;
    if (serialNumber !== undefined) {
      const key = `${issuer?.organization ?? ""}/${serialNumber}`;
      if (reported.has(key)) continue;
      reported.add(key);
    }
    const { reason, date } = revocation;
    revocations.push({
      value: date === undefined ? { reason } : { reason, date },
      // The CA vouches for why it revoked a certificate.
      verified: true,
      sources: [source],
    });
  }
}

function certificate_type_score(type?: CertificateType) {
  if (type === "EV") return 4;
  else if (type === "IV") return 3;
  else if (type === "OV") return 2;
  else if (type === "DV") return 1;
  return 0;
}
