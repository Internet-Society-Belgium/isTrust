import {
  defineCheck,
  findings,
  key,
  merge,
  type Check,
  type Env,
  type Findings,
  type Key,
  type Subject,
} from "./check";
import { checks, history, type VisitReader } from "./checks";
import { keys } from "./keys";
import * as owner_labels from "./owner/labels";
import * as disposableEmail from "./provider/disposable_email";
import { ProviderType } from "./provider/type";
import * as urlShortener from "./provider/url_shortener";
import * as psl from "./psl";
import {
  same,
  verification_rank,
  type Cache,
  type DomainNames,
  type Finding,
  type Label,
  type LabelId,
  type Link,
  type LinkKind,
  type OwnerFinding,
  type OwnerSource,
  type OwnerVerification,
  type Source,
} from "./type";
import { parse_domain } from "./utils/domain";
import { ErrorType, UserMessage } from "./utils/error";
import * as rdap from "./whois/rdap";

export type {
  Check,
  Env,
  Findings,
  Key,
  Subject,
  Finding,
  OwnerFinding,
  Source,
  DomainNames,
  Link,
  LinkKind,
  OwnerSource,
  OwnerVerification,
  Label,
  LabelId,
  Cache,
  ErrorType,
  UserMessage,
  ProviderType,
  VisitReader,
};

export {
  checks,
  history,
  defineCheck,
  findings,
  key,
  merge,
  same,
  verification_rank,
  keys,
};

export async function get_domain(
  query: string,
  cache: Cache,
): Promise<DomainNames> {
  const absolute = parse_domain(query);

  const effective = await psl.get_effective_domain(absolute, cache);

  return {
    absolute,
    effective,
  };
}

// Marks every list out of date, so each downloads again when next used. The
// old copy stays until the new one has arrived.
export async function expire_cache(cache: Cache) {
  await Promise.all(
    [disposableEmail, urlShortener, psl, rdap, owner_labels].map((list) =>
      list.expire(cache),
    ),
  );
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
