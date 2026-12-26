import * as lookup from "@istrust/lookup";
import type { Context } from "./rule";

// Some CAs backdate by up to a day; one more is a margin.
export const BACKDATED_DAYS = 2;

const DAY_MS = 24 * 60 * 60 * 1000;

const dated = (
  source: lookup.OwnerSource,
): source is lookup.OwnerSource & { issued: string } =>
  source.verification !== undefined && source.issued !== undefined;

// A certificate issued before the registration went to an earlier owner.
export function current(source: lookup.OwnerSource, ctx: Context) {
  if (source.verification === undefined) return false;
  if (!dated(source) || ctx.registered === undefined) return true;
  if (ctx.registered === "pending") return false;
  // As days: a registration's time of day must not shrink the margin.
  const registered_day = Math.floor(ctx.registered.getTime() / DAY_MS) * DAY_MS;
  return (
    new Date(source.issued).getTime() >=
    registered_day - BACKDATED_DAYS * DAY_MS
  );
}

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

export function uncompared(
  finding: lookup.OwnerFinding<unknown>,
  ctx: Context,
) {
  return ctx.registered === undefined && finding.sources.some(dated);
}

// The earliest: a registrar's later date (a transfer) never outdates a
// verification.
export function registration(found: lookup.Findings): Date | undefined {
  const times = found
    .get(lookup.keys.domain.registration)
    .map(({ value }) => new Date(value).getTime())
    .filter((time) => !Number.isNaN(time));
  return times.length > 0 ? new Date(Math.min(...times)) : undefined;
}
