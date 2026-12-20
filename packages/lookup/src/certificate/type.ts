import { OwnerFinding } from "../type";

export type BusinessCategory =
  | "Private Organization"
  | "Government Entity"
  | "Business Entity"
  | "Non-Commercial Entity";

export interface CertificateData {
  individuals: OwnerFinding<string>[];
  organizations: OwnerFinding<string>[];
  countries: OwnerFinding<string>[];
}
