import { Finding } from "../type";

export type ProviderType = "disposable_email" | "url_shortener";

export interface ProviderData {
  providers: Finding<ProviderType>[];
}
