import { Finding, OwnerFinding } from "../type";

export interface WHOISData {
  registrations: Finding<string>[];
  organizations: OwnerFinding<string>[];
  individuals: OwnerFinding<string>[];
  countries: OwnerFinding<string>[];
}
