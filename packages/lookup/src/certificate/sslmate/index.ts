import * as x509 from "@/certificate/x509";
import { X509Data } from "@/certificate/x509/type";
import { source_error } from "@/utils/error";
import { validate_sslmate_search } from "./type";

// Throws when the source can't be read, or once `signal` aborts.
export async function get_data(domain: string, signal?: AbortSignal) {
  const data: X509Data[] = [];

  try {
    // https://sslmate.com/help/reference/ct_search_api_v1#api_list
    const res = await fetch(
      `https://api.certspotter.com/v1/issuances?domain=${domain}&match_wildcards=true&expand=dns_names&expand=cert_der`,
      { signal },
    );

    if (!res.ok) throw source_error("No certificate response");

    const jsonSearch: unknown = await res.json();
    const resultsSearch = validate_sslmate_search(jsonSearch);

    // A certificate that can't be read is skipped; the source fails only when
    // every one failed, so an empty answer always means no certificate.
    let failure: Error | undefined;
    const now = new Date();

    for (const resultSearch of resultsSearch) {
      if (resultSearch.revoked === true) continue;

      try {
        const notBefore = new Date(resultSearch.not_before);
        const notAfter = new Date(resultSearch.not_after);
        if (now < notBefore || now > notAfter) continue;
      } catch (error) {
        console.error(error);
      }

      try {
        const cert = x509.parse_cert(resultSearch.cert_der);

        if (!(await x509.is_valid_cert(cert, domain))) continue;

        data.push(await x509.get_data(cert));
      } catch (error) {
        console.error(error);
        failure = error as Error;
      }
    }

    if (data.length === 0 && failure !== undefined) throw failure;
  } catch (e) {
    if (signal?.aborted === true) throw e;
    const error = e as Error;
    throw source_error(`${error.message} from Certspotter`);
  }

  return data;
}
