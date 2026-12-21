import * as lookup from "@istrust/lookup";
import type { Context } from "./rule";

// How many days a certificate authority may date a certificate before it was
// issued: some backdate it by up to a day, and one more day is a margin.
export const BACKDATED_DAYS = 2;

const DAY_MS = 24 * 60 * 60 * 1000;

// A CA's verification with the date of its certificate: it is compared with
// the domain's registration.
const dated = (
  source: lookup.OwnerSource,
): source is lookup.OwnerSource & { issued: string } =>
  source.verifier === "ca" &&
  source.verification !== undefined &&
  source.issued !== undefined;

// Whether a source verified the current owner. A registry's verification
// always does. A CA's does when its certificate was issued after the domain's
// registration: one issued before was issued to an earlier owner (the
// domain was deleted and registered again). Without either date, it counts.
// While the registration date may still come, a dated one doesn't count yet.
export function current(source: lookup.OwnerSource, ctx: Context) {
  if (source.verification === undefined) return false;
  if (!dated(source) || ctx.registered === undefined) return true;
  if (ctx.registered === "pending") return false;
  // Both dates as days: `issued` is a day, and a registration's time of day
  // must not shrink the margin.
  const registered_day = Math.floor(ctx.registered.getTime() / DAY_MS) * DAY_MS;
  return (
    new Date(source.issued).getTime() >=
    registered_day - BACKDATED_DAYS * DAY_MS
  );
}

// How far a finding about the owner is verified for the current owner:
// `verified` by a current source; `pending` while only a CA verified it and
// the registration date may still come; `outdated` when only a CA verified it,
// before the registration; `declared` otherwise.
export type OwnerStanding = "verified" | "pending" | "outdated" | "declared";

export function standing(
  finding: lookup.OwnerFinding<unknown>,
  ctx: Context,
): OwnerStanding {
  const { sources } = finding;
  if (sources.some((source) => current(source, ctx))) return "verified";
  if (ctx.registered === "pending" && sources.some(dated)) return "pending";
  return sources.some((source) => source.verification !== undefined)
    ? "outdated"
    : "declared";
}

// Whether a CA verified the finding without its date being compared, as there
// is no registration date.
export function uncompared(
  finding: lookup.OwnerFinding<unknown>,
  ctx: Context,
) {
  return (
    ctx.registered === undefined &&
    finding.sources.some(dated) &&
    !finding.sources.some(
      (source) => source.verifier !== "ca" && source.verification !== undefined,
    )
  );
}

// The date the rules compare a CA's verification with: the earliest
// registration whois gives, so a registrar's later date (a transfer to it) never
// makes a verification look outdated.
export function registration(found: lookup.Findings): Date | undefined {
  const times = found
    .get(lookup.keys.domain.registration)
    .map(({ value }) => new Date(value).getTime())
    .filter((time) => !Number.isNaN(time));
  return times.length > 0 ? new Date(Math.min(...times)) : undefined;
}
