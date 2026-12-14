import * as blacklist from "./blacklist";
import * as certificate from "./certificate";
import * as dnssec from "./dnssec";
import * as provider from "./provider";
import * as disposableEmail from "./provider/disposable_email";
import { ProviderType } from "./provider/type";
import * as urlShortener from "./provider/url_shortener";
import * as psl from "./psl";
import {
  merge_findings,
  type Cache,
  type Finding,
  type Label,
  type LabelId,
  type OwnerFinding,
  type OwnerSource,
  type OwnerVerification,
  type OwnerVerifier,
  type Source,
} from "./type";
import { parse_domain } from "./utils/domain";
import { ErrorType } from "./utils/error";
import * as whois from "./whois";
import * as whois_privacy from "./whois_privacy";
import * as whois_proxy from "./whois_proxy";
import * as rdap from "./whois/rdap";

export type {
  Finding,
  OwnerFinding,
  Source,
  OwnerSource,
  OwnerVerification,
  OwnerVerifier,
  Label,
  LabelId,
  Cache,
  ErrorType,
  ProviderType,
};

export { merge_findings };

export async function get_domain(query: string, cache: Cache) {
  const absolute = parse_domain(query);

  const effective = await psl.get_effective_domain(absolute, cache);

  return {
    absolute,
    effective,
  };
}

export async function get_blacklist_data(domain: string) {
  return await blacklist.get_data(domain);
}

export async function get_provider_data(domain: string, cache: Cache) {
  return await provider.get_data(domain, cache);
}

export async function get_whois_data(
  effectiveDomain: string,
  cache: Cache,
  canBypassCORS: boolean = false,
) {
  return await whois.get_data(effectiveDomain, cache, canBypassCORS);
}

export async function get_certificate_data(
  effectiveDomain: string,
  canBypassCORS: boolean = false,
) {
  return await certificate.get_data(effectiveDomain, canBypassCORS);
}

export async function get_dnssec_data(
  domain: string,
  canBypassCORS: boolean = false,
) {
  return await dnssec.get_data(domain, canBypassCORS);
}

export async function is_whois_privacy(name: string) {
  return await whois_privacy.is_privacy(name);
}

export async function is_whois_proxy(name: string, cache: Cache) {
  return await whois_proxy.is_proxy(name, cache);
}

export async function update_cache(cache: Cache) {
  await Promise.allSettled([
    disposableEmail.update(cache),
    urlShortener.update(cache),
    psl.update(cache),
    rdap.update(cache),
    whois_proxy.update(cache),
  ]);
}
