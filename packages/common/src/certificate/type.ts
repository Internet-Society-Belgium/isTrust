import { Finding } from "../type";
import { Revocation } from "./revocation/type";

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
  // when. The UI decides which reasons need an alert.
  revocations: Finding<Revocation>[];
}
