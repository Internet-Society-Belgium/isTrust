import { OwnerVerification } from "../../type";

export interface X509Issuer {
  organization: string;
  country?: string;
  links: string[];
}

export interface X509Data {
  // How strictly the CA verified the owner. Absent for DV certificates.
  verification?: OwnerVerification;
  issuer?: X509Issuer;
  // The given name and the surname, each as its own name.
  individualNames?: string[];
  organization?: string;
  country?: string;
  incCountry?: string;
  // The day the certificate became valid (its notBefore), as YYYY-MM-DD.
  issued?: string;
}
