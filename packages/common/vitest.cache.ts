import { InformationCache } from "./src/type";

// An InformationCache kept in a Map, for tests. `data` exposes what was stored.
export function memory_cache(): InformationCache & {
  data: Map<string, string>;
} {
  const data = new Map<string, string>();
  return {
    data,
    set: (key, value) => {
      data.set(key, value);
      return Promise.resolve();
    },
    get: (key) => Promise.resolve(data.get(key)),
    clear: (prefix) => {
      for (const key of data.keys()) {
        if (key.startsWith(prefix)) data.delete(key);
      }
      return Promise.resolve();
    },
  };
}
