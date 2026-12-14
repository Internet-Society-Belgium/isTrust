import { Cache } from "./type";

// An in-memory cache for offline tests. `proxies` preloads an up-to-date proxy
// list, so the labeller never downloads it.
export function test_cache(proxies: string[] = []): Cache {
  const store = new Map<string, string>([
    ["whois_proxy", JSON.stringify(proxies)],
    ["whois_proxy#lastUpdate", new Date().toISOString()],
  ]);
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
