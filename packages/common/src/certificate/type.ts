import { CountryRole } from "../country/type";
import { Finding } from "../type";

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
  countries: Finding<string, CountryRole>[];
}
