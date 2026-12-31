import * as x509 from "@/certificate/x509";
import { X509Data } from "@/certificate/x509/type";
import { source_error } from "@/utils/error";
import { validate_crtsh_search } from "./type";

// Throws when the source can't be read, or once `signal` aborts.
export async function get_data(domain: string, signal?: AbortSignal) {
  const data: X509Data[] = [];

  try {
    const res = await fetch(
      `https://crt.sh/?exclude=expired&deduplicate=Y&output=json&match=single&CN=${domain}`,
      { signal },
    );

    if (!res.ok) throw source_error("No certificate response");

    const jsonSearch: unknown = await res.json();
    const resultsSearch = validate_crtsh_search(jsonSearch);

    // A certificate that can't be read is skipped; the source fails only when
    // every one failed, so an empty answer always means no certificate.
    let failure: Error | undefined;
    for (const resultSearch of resultsSearch) {
      try {
        let textCertificate: string | undefined = undefined;

        let retries = 0;
        while (textCertificate === undefined && retries < 2) {
          try {
            const resCertificate = await fetch(
              `https://crt.sh/?d=${resultSearch.id.toString()}`,
              { signal },
            );
            textCertificate = await resCertificate.text();
          } catch (error) {
            if (signal?.aborted === true) throw error;
            console.error(error);
          }

          retries += 1;

          await new Promise((resolve) => setTimeout(resolve, 100));
        }

        if (textCertificate === undefined)
          throw new Error("certificate fetch failed");

        const cert = x509.parse_cert(textCertificate);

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
    throw source_error(`${error.message} from crt.sh`);
  }

  return data;
}
