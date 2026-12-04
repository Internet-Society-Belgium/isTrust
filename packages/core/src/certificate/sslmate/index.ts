import { Source } from "../../type";
import { source_error } from "../../utils/error";
import { revocation_reason } from "../revocation/type";
import * as x509 from "../x509";
import { X509Data } from "../x509/type";
import { validate_sslmate_search } from "./type";

// Reports which certificates their CA revoked, and why.
export const SOURCE: Source = {
  organization: "SSLMate",
  country: "US",
  links: ["https://sslmate.com/certspotter/"],
};

export async function get_data(domain: string) {
  const data: X509Data[] = [];

  try {
    // https://sslmate.com/help/reference/ct_search_api_v1#api_list
    const res = await fetch(
      `https://api.certspotter.com/v1/issuances?domain=${domain}&match_wildcards=true&expand=dns_names&expand=cert_der&expand=revocation`,
    );

    if (!res.ok) throw source_error("No certificate response");

    const jsonSearch: unknown = await res.json();
    const resultsSearch = validate_sslmate_search(jsonSearch);

    const now = new Date();

    for (const resultSearch of resultsSearch) {
      try {
        const notBefore = new Date(resultSearch.not_before);
        const notAfter = new Date(resultSearch.not_after);
        if (now < notBefore || now > notAfter) continue;
      } catch (error) {
        console.error(error);
      }

      const cert = x509.parse_cert(resultSearch.cert_der);

      if (!(await x509.is_valid_cert(cert, domain))) continue;

      const certData = x509.get_data(cert);
      // Certspotter reports revocation: null when it doesn't know.
      const { revoked, revocation } = resultSearch;
      const reason = revocation_reason(revocation?.reason);
      // A hold is a suspension the CA can lift: not a revocation.
      if (revoked === true && reason !== "certificateHold") {
        const time = revocation?.time;
        certData.revocation = {
          status: "revoked",
          reason,
          ...(typeof time === "string"
            ? { date: new Date(time).toISOString() }
            : {}),
        };
      } else {
        certData.revocation = {
          status: revoked === false ? "good" : "unknown",
        };
      }
      data.push(certData);
    }
  } catch (e) {
    const error = e as Error;
    console.error(`${error.message} from Certspotter`);
  }

  return data;
}
