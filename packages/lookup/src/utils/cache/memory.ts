import { Cache } from "@/type";

export function memory_cache(): Cache {
  const store = new Map<string, string>();
  return {
    set: (key, value) => {
      store.set(key, value);
      return Promise.resolve();
    },
    get: (key) => Promise.resolve(store.get(key)),
    clear: (prefix) => {
      for (const key of store.keys()) {
        if (key.startsWith(prefix)) store.delete(key);
      }
      return Promise.resolve();
    },
  };
}
