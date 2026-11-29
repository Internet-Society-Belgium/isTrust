import { Finding } from "../type";
import { Revocation } from "./revocation/type";

// A revocation the UI can date.
export type DatedRevocation = Required<Revocation>;

export type CertificateType = "DV" | "IV" | "OV" | "EV";

export type BusinessCategory =
  | "Private Organization"
  | "Government Entity"
  | "Business Entity"
  | "Non-Commercial Entity";

export interface CertificateData {
  types: Finding<CertificateType>[];
  individuals: Finding<string>[];
  organizations: Finding<string>[];
  countries: Finding<string>[];
  // Current certificates their certificate authority revoked, with why and
  // when. A third-party rating; the UI decides which reasons are an Alert
  // (ADR-0001). Revoked certificates are not owner findings any more: they
  // are dropped from the lists above (ADR-0005).
  revocations: Finding<DatedRevocation>[];
}
