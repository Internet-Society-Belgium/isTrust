/* global localStorage */
import type { Cache } from "@istrust/lookup";

// The cache both apps keep their lists and lookups in: the page's localStorage.
export const local_storage_cache: Cache = {
  set: async (key: string, value: string) => {
    return new Promise<void>((resolve) => {
      localStorage.setItem(key, value);
      resolve();
    });
  },
  get: async (key: string) => {
    return new Promise<string | undefined>((resolve) => {
      const item = localStorage.getItem(key);
      if (item === null) {
        resolve(undefined);
      } else {
        resolve(item);
      }
    });
  },
  clear: (prefix: string) => {
    // The keys first: removing one while walking by index skips the next.
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(prefix)) localStorage.removeItem(key);
    }
    return Promise.resolve();
  },
};
