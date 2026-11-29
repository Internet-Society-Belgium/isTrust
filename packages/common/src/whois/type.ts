import { CountryRole } from "../country/type";
import { Finding } from "../type";

export interface WHOISData {
  registrations: Finding<string>[];
  organizations: Finding<string>[];
  individuals: Finding<string>[];
  countries: Finding<string, CountryRole>[];
}
