import { CertificateType } from "../type";

export interface X509Issuer {
  organization: string;
  country?: string;
  links: string[];
}

export interface X509Data {
  type: CertificateType;
  // Revocation status: true when checked and not revoked, false when
  // revoked, absent when unknown.
  verified?: boolean;
  issuer?: X509Issuer;
  // The given name and the surname, each as its own name.
  individualNames?: string[];
  organization?: string;
  country?: string;
  incCountry?: string;
}
