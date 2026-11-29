import { CountryRole } from "../country";
import { Finding } from "../type";

export interface WHOISData {
  registrations: Finding<string>[];
  organizations: Finding<string>[];
  individuals: Finding<string>[];
  countries: Finding<string, CountryRole>[];
}
