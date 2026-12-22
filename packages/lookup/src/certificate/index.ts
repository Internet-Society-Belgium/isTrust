import {
  improve_findings,
  OwnerFinding,
  OwnerSource,
  verification_rank,
} from "../type";
import * as crtsh from "./crtsh";
import * as merkelmap from "./merkelmap";
import * as sslmate from "./sslmate";
import { CertificateData } from "./type";
import { X509Data } from "./x509/type";

const DATA_SOURCE: {
  get: (domain: string, signal?: AbortSignal) => Promise<X509Data[]>;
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

// The certificates of the first source that has some. Throws when no source
// could be read (none said there are no certificates), or once `signal` aborts.
export async function get_data(
  domain: string,
  canBypassCORS: boolean,
  signal?: AbortSignal,
) {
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

  let failure: Error | undefined;
  let answered = false;
  for (const dataSource of dataSources) {
    let x509sData: X509Data[];
    try {
      x509sData = await dataSource.get(domain, signal);
    } catch (error) {
      if (signal?.aborted === true) throw error;
      console.error(error);
      failure = error as Error;
      continue;
    }
    answered = true;

    if (x509sData.length === 0) continue;

    // The strictest certificates first, so their names are listed first.
    x509sData.sort((a, b) => verification_rank(b) - verification_rank(a));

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

  if (!answered && failure !== undefined) throw failure;

  return certificateData;
}

// A new source object per finding: merging updates sources in place. A CA's
// verification carries the issue date of its certificate: the rules compare it
// with the domain's registration (a certificate issued before it verified an
// earlier owner).
function ca_sources(x509Data: X509Data): OwnerSource[] {
  if (x509Data.issuer === undefined) return [];
  if (x509Data.verification === undefined) return [{ ...x509Data.issuer }];
  const source: OwnerSource = {
    ...x509Data.issuer,
    verification: x509Data.verification,
  };
  if (x509Data.issued !== undefined) source.issued = x509Data.issued;
  return [source];
}
