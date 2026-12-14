import { improve_findings, OwnerFinding, OwnerSource } from "../type";
import * as crtsh from "./crtsh";
import * as merkelmap from "./merkelmap";
import * as sslmate from "./sslmate";
import { CertificateData } from "./type";
import { X509Data } from "./x509/type";

const DATA_SOURCE: {
  get: (domain: string) => Promise<X509Data[]>;
  cors: boolean;
}[] = [
  {
    get: sslmate.get_data,
    cors: false,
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

export async function get_data(domain: string, canBypassCORS: boolean) {
  const certificateData: CertificateData = {
    individuals: [],
    organizations: [],
    countries: [],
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

  for (const dataSource of dataSources) {
    const x509sData = await dataSource.get(domain);

    if (x509sData.length === 0) continue;

    // The strictest certificates first, so their names are listed first.
    x509sData.sort((a, b) => rank(b) - rank(a));

    for (const x509Data of x509sData) {
      const add = (findings: OwnerFinding<string>[], value?: string) => {
        if (value === undefined) return;
        improve_findings(findings, { value, sources: ca_sources(x509Data) });
      };

      for (const individualName of x509Data.individualNames ?? []) {
        add(certificateData.individuals, individualName);
      }
      add(certificateData.countries, x509Data.country);
      add(certificateData.organizations, x509Data.organization);
      add(certificateData.countries, x509Data.incCountry);
    }

    return certificateData;
  }
}

function rank({ verification }: X509Data) {
  return verification === "legitimacy"
    ? 2
    : verification === "identity"
      ? 1
      : 0;
}

// A new source object per finding: merging updates sources in place.
function ca_sources(x509Data: X509Data): OwnerSource[] {
  if (x509Data.issuer === undefined) return [];
  if (x509Data.verification === undefined) return [{ ...x509Data.issuer }];
  return [
    {
      ...x509Data.issuer,
      verification: x509Data.verification,
      verifier: "ca",
    },
  ];
}
