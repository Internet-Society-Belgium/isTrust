import * as x509 from "@/certificate/x509";
import { X509Data } from "@/certificate/x509/type";
import { source_error } from "@/utils/error";
import {
  validate_merkelmap_certificate,
  validate_merkelmap_search,
} from "./type";

// Throws when the source can't be read, or once `signal` aborts.
export async function get_data(domain: string, signal?: AbortSignal) {
  const data: X509Data[] = [];

  try {
    let page = 0;
    let has_next_page = true;
    const results = [];

    while (has_next_page) {
      const resSearch = await fetch(
        `https://api.merklemap.com/v1/certificates/${domain}?page=${page.toString()}`,
        { signal },
      );

      if (!resSearch.ok) throw source_error("No certificate response");

      const jsonSearch: unknown = await resSearch.json();
      const resultsSearch = validate_merkelmap_search(jsonSearch);

      results.push(...resultsSearch.certificates);

      has_next_page = resultsSearch.has_next_page;
      page += 1;
    }

    // A certificate that can't be read is skipped; the source fails only when
    // every one failed, so an empty answer always means no certificate.
    let failure: Error | undefined;
    const now = new Date();

    for (const result of results) {
      try {
        const notBefore = new Date(result.not_before);
        const notAfter = new Date(result.not_after);
        if (now < notBefore || now > notAfter) continue;
      } catch (error) {
        console.error(error);
      }

      try {
        const resCertificate = await fetch(
          `https://api.merklemap.com/v1/certificates/hash/${result.fingerprint_sha256}`,
          { signal },
        );

        if (!resCertificate.ok) throw source_error("No certificate response");

        const jsonCertificate: unknown = await resCertificate.json();
        const resultCertificate =
          validate_merkelmap_certificate(jsonCertificate);

        if (!resultCertificate.x509_info.is_valid) continue;

        const cert = x509.parse_cert(resultCertificate.raw_certificate_der);

        if (!(await x509.is_valid_cert(cert, domain))) continue;

        data.push(await x509.get_data(cert));
      } catch (error) {
        if (signal?.aborted === true) throw error;
        console.error(error);
        failure = error as Error;
      }
    }

    if (data.length === 0 && failure !== undefined) throw failure;
  } catch (e) {
    if (signal?.aborted === true) throw e;
    const error = e as Error;
    throw source_error(`${error.message} from Merkelmap`);
  }

  return data;
}
