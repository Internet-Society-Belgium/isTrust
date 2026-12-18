import { Cache, merge_findings } from "./type";

// What a finding is about.
export type Subject = "owner" | "domain" | "server" | "provider";

// A typed name for one kind of finding. `F` is the finding type it holds. `I`
// is its id, so the types tell two keys holding the same `F` apart.
export interface Key<
  F,
  S extends Subject = Subject,
  I extends string = string,
> {
  id: I;
  subject: S;
  _f?: F;
}

// `key<F>()(subject, name)` gives the key `subject.name` holding `F`. Two calls,
// so `F` is written and the subject and name inferred.
export const key =
  <F>() =>
  <S extends Subject, N extends string>(
    subject: S,
    name: N,
  ): Key<F, S, `${S}.${N}`> => ({
    id: `${subject}.${name}`,
    subject,
  });

// The findings of one or more checks, by key.
export interface Findings {
  get<F>(k: Key<F>): F[];
  has(k: Key<unknown>): boolean;
  entries(): [Key<unknown>, unknown[]][];
  // For JSON.stringify (the apps' debug view): the values by key ID.
  toJSON(): Record<string, unknown[]>;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export const findings = (...pairs: [Key<any>, any[]][]): Findings => {
  const byId = new Map<string, [Key<unknown>, unknown[]]>();
  for (const [k, values] of pairs) {
    const existing = byId.get(k.id);
    byId.set(k.id, [k, [...(existing?.[1] ?? []), ...(values as unknown[])]]);
  }
  return {
    get: <F>(k: Key<F>) => (byId.get(k.id)?.[1] ?? []) as F[],
    has: (k) => (byId.get(k.id)?.[1].length ?? 0) > 0,
    entries: () => [...byId.values()],
    toJSON: () =>
      Object.fromEntries(
        [...byId.values()].map(([k, values]) => [k.id, values]),
      ),
  };
};

// Merges the findings of several checks, key by key: the same value found
// twice becomes one finding with the sources and labels of both.
export const merge = (...all: Findings[]): Findings => {
  const byId = new Map<string, [Key<unknown>, any[]]>();
  for (const found of all) {
    for (const [k, values] of found.entries()) {
      const merged = merge_findings(byId.get(k.id)?.[1], values as any[]);
      byId.set(k.id, [k, merged ?? []]);
    }
  }
  return findings(...byId.values());
};
/* eslint-enable @typescript-eslint/no-explicit-any */

export interface Env {
  cache: Cache;
  canBypassCORS: boolean;
}

// A check: the domain name it runs on, the keys it writes, and how it runs.
// `effective` is the registrable domain, `absolute` the full host name.
export interface Check<K> {
  id: string;
  scope: "effective" | "absolute";
  keys: K;
  // Its findings carry the owner verification of a certificate authority: until
  // it resolves, a value only declared may still be verified (ADR-0002).
  verifies?: boolean;
  run(name: string, env: Env): Promise<Findings>;
}

export const defineCheck = <K extends Record<string, Key<unknown>>>(
  c: Check<K>,
) => c;
