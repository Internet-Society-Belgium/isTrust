import { Cache } from "../../type";

export async function out_of_date(cache: Cache, key: string, days: number) {
  const lastUpdate = await cache.get(key);

  const cachingOutdated = new Date().setDate(new Date().getDate() - days);

  return (
    lastUpdate === undefined || new Date(lastUpdate).getTime() < cachingOutdated
  );
}

export async function updated(cache: Cache, key: string) {
  await cache.set(key, new Date().toISOString());
}

// A lock older than this was left by a context that closed mid-update (a tab,
// the popup): it no longer holds.
const MUTEX_STALE_MS = 30_000;

// The lock holds the time it was taken. Anything else, such as "false" or the
// "true" older versions stored, is free.
function held(value: string | undefined) {
  const taken = Number(value);
  return Number.isFinite(taken) && Date.now() - taken < MUTEX_STALE_MS;
}

export async function waitMutex(cache: Cache, key: string) {
  while (held(await cache.get(key))) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  await cache.set(key, String(Date.now()));
}

export async function releaseMutex(cache: Cache, key: string) {
  await cache.set(key, "false");
}
