import { RevocationStatus } from "../revocation/type";
import { CertificateType } from "../type";

export interface X509Issuer {
  organization: string;
  country?: string;
  links: string[];
}

export interface X509Data {
  type: CertificateType;
  // Hex, with the issuer it tells two certificates apart across sources.
  serialNumber?: string;
  // Absent when not checked, like unknown.
  revocation?: RevocationStatus;
  issuer?: X509Issuer;
  // The given name and the surname, each as its own name.
  individualNames?: string[];
  organization?: string;
  country?: string;
  incCountry?: string;
}
