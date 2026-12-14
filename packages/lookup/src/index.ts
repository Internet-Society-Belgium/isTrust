import {
  defineCheck,
  findings,
  key,
  merge,
  type Check,
  type Descriptor,
  type Env,
  type Findings,
  type Key,
  type Subject,
} from "./check";
import { CHECKS } from "./checks";
import { HISTORY, historyDescriptor } from "./history/keys";
import { OWNER } from "./owner/keys";
import * as owner_labels from "./owner/labels";
import * as disposableEmail from "./provider/disposable_email";
import { ProviderType } from "./provider/type";
import * as urlShortener from "./provider/url_shortener";
import * as psl from "./psl";
import {
  normalize,
  verification_rank,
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
import * as rdap from "./whois/rdap";

export type {
  Check,
  Descriptor,
  Env,
  Findings,
  Key,
  Subject,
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

export {
  CHECKS,
  defineCheck,
  findings,
  key,
  merge,
  normalize,
  verification_rank,
  OWNER,
  HISTORY,
};
export { historyDescriptor };

export async function get_domain(query: string, cache: Cache) {
  const absolute = parse_domain(query);

  const effective = await psl.get_effective_domain(absolute, cache);

  return {
    absolute,
    effective,
  };
}

export async function update_cache(cache: Cache) {
  await Promise.allSettled([
    disposableEmail.update(cache),
    urlShortener.update(cache),
    psl.update(cache),
    rdap.update(cache),
    owner_labels.update(cache),
  ]);
}
