import { Cache } from "./type";

export function memory_cache(entries: [string, string][] = []): Cache {
  const store = new Map(entries);
  return {
    set: (key, value) => {
      store.set(key, value);
      return Promise.resolve();
    },
    get: (key) => Promise.resolve(store.get(key)),
    clear: (prefix) => {
      for (const key of [...store.keys()]) {
        if (key.startsWith(prefix)) store.delete(key);
      }
      return Promise.resolve();
    },
  };
}

// For offline tests: an up-to-date proxy list, so the labeller never downloads it.
export const test_cache = (proxies: string[] = []): Cache =>
  memory_cache([
    ["whois_proxy", JSON.stringify(proxies)],
    ["whois_proxy#lastUpdate", new Date().toISOString()],
  ]);
