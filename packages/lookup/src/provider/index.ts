import { Cache, improve_findings } from "../type";
import * as disposable_email from "./disposable_email";
import { ProviderData } from "./type";
import * as url_shortener from "./url_shortener";

export async function get_data(domain: string, cache: Cache) {
  const data: ProviderData = {
    providers: [],
  };

  const disposableEmailProvider = await disposable_email.get_data(
    domain,
    cache,
  );

  for (const provider of disposableEmailProvider.providers) {
    data.providers = improve_findings(data.providers, provider);
  }

  const urlShortenerProvider = await url_shortener.get_data(domain, cache);

  for (const provider of urlShortenerProvider.providers) {
    data.providers = improve_findings(data.providers, provider);
  }

  return data;
}
