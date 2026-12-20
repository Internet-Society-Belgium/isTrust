import { afterEach, expect, test, vi } from "vitest";
import { releaseMutex, waitMutex } from ".";
import { test_cache } from "../../test_cache";

const KEY = "list#loading";

afterEach(() => {
  vi.useRealTimers();
});

test("a free lock is taken at once", async () => {
  const cache = test_cache();
  await cache.set(KEY, "false");

  await waitMutex(cache, KEY);

  expect(Number(await cache.get(KEY))).toBeGreaterThan(0);
});

test("a lock from an older version does not hold", async () => {
  const cache = test_cache();
  await cache.set(KEY, "true");

  await waitMutex(cache, KEY);

  expect(Number(await cache.get(KEY))).toBeGreaterThan(0);
});

test("a lock waits until it is released", async () => {
  vi.useFakeTimers();
  const cache = test_cache();
  await waitMutex(cache, KEY);

  let taken = false;
  const second = waitMutex(cache, KEY).then(() => {
    taken = true;
  });
  await vi.advanceTimersByTimeAsync(1000);
  expect(taken).toBe(false);

  await releaseMutex(cache, KEY);
  await vi.advanceTimersByTimeAsync(100);
  await second;
  expect(taken).toBe(true);
});

test("a lock left by a closed context stops holding after 30 s", async () => {
  vi.useFakeTimers();
  const cache = test_cache();
  await waitMutex(cache, KEY);

  let taken = false;
  const second = waitMutex(cache, KEY).then(() => {
    taken = true;
  });
  await vi.advanceTimersByTimeAsync(29_000);
  expect(taken).toBe(false);

  await vi.advanceTimersByTimeAsync(1_100);
  await second;
  expect(taken).toBe(true);
});
