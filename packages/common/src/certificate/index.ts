import { improve_informations, InformationCache } from "../type";
import * as crtsh from "./crtsh";
import * as merkelmap from "./merkelmap";
import * as sslmate from "./sslmate";
import { CertificateData, CertificateType } from "./type";
import { X509Data } from "./x509/type";

// Queried in this order, the first source with results wins. Certspotter comes
// first: it works without bypassing CORS and it reports revoked certificates.
// crt.sh and MerkleMap are only reachable from the extension, and their
// certificates are checked against their CRLs (see x509.get_checked_data).
const DATA_SOURCE: {
  get: (domain: string, cache: InformationCache) => Promise<X509Data[]>;
  cors: boolean;
}[] = [
  {
    get: sslmate.get_data,
    cors: false,
  },
  {
    get: crtsh.get_data,
    cors: true,
  },
  {
    get: merkelmap.get_data,
    cors: true,
  },
];

export async function get_data(
  domain: string,
  cache: InformationCache,
  canBypassCORS: boolean,
) {
  const certificateData: CertificateData = {
    types: [],
    individuals: [],
    organizations: [],
    countries: [],
  };

  const dataSources = DATA_SOURCE.filter(({ cors }) =>
    canBypassCORS ? true : !cors,
  );

  for (const dataSource of dataSources) {
    // Revoked certificates say nothing about the owner: drop them.
    const x509sData = (await dataSource.get(domain, cache)).filter(
      ({ verified }) => verified !== false,
    );

    if (x509sData.length === 0) continue;

    x509sData.sort(
      (a, b) => certificate_type_score(b.type) - certificate_type_score(a.type),
    );

    for (const x509Data of x509sData) {
      const improvedTypes = improve_informations(certificateData.types, {
        value: x509Data.type,
        verified: x509Data.verified === true,
        sources: x509Data.issuer !== undefined ? [x509Data.issuer] : [],
      });
      if (improvedTypes.length > 0) {
        certificateData.types = improvedTypes;
      }

      for (const individualName of x509Data.individualNames ?? []) {
        const improvedIndividuals = improve_informations(
          certificateData.individuals,
          {
            value: individualName,
            verified: x509Data.verified === true,
            sources: x509Data.issuer !== undefined ? [x509Data.issuer] : [],
          },
        );
        if (improvedIndividuals.length > 0) {
          certificateData.individuals = improvedIndividuals;
        }
      }

      if (x509Data.country !== undefined) {
        const improvedCountries = improve_informations(
          certificateData.countries,
          {
            value: x509Data.country,
            verified: x509Data.verified === true,
            sources: x509Data.issuer !== undefined ? [x509Data.issuer] : [],
          },
        );
        if (improvedCountries.length > 0) {
          certificateData.countries = improvedCountries;
        }
      }

      if (x509Data.organization !== undefined) {
        const improvedOrganizations = improve_informations(
          certificateData.organizations,
          {
            value: x509Data.organization,
            verified: x509Data.verified === true,
            sources: x509Data.issuer !== undefined ? [x509Data.issuer] : [],
          },
        );
        if (improvedOrganizations.length > 0) {
          certificateData.organizations = improvedOrganizations;
        }
      }

      if (x509Data.incCountry !== undefined) {
        const improvedCountries = improve_informations(
          certificateData.countries,
          {
            value: x509Data.incCountry,
            verified: x509Data.verified === true,
            sources: x509Data.issuer !== undefined ? [x509Data.issuer] : [],
          },
        );
        if (improvedCountries.length > 0) {
          certificateData.countries = improvedCountries;
        }
      }
    }

    return certificateData;
  }
}

function certificate_type_score(type?: CertificateType) {
  if (type === "EV") return 4;
  else if (type === "IV") return 3;
  else if (type === "OV") return 2;
  else if (type === "DV") return 1;
  return 0;
}
