export interface Memo<T> {
  promise: Promise<T | undefined>;
  // Bytes held once loaded.
  size: number;
}

// Shares one load per key. Once a value is loaded, the oldest others are
// dropped until all fit in `budget` bytes.
export function memoize<T>(
  map: Map<string, Memo<T>>,
  key: string,
  load: () => Promise<T | undefined>,
  size: (value: T) => number,
  budget: number,
) {
  const memo = map.get(key);
  if (memo !== undefined) return memo.promise;

  const created: Memo<T> = {
    size: 0,
    promise: load().then((value) => {
      if (map.get(key) !== created) return value;
      // Don't keep failures: the next lookup retries.
      if (value === undefined) {
        map.delete(key);
        return value;
      }
      created.size = size(value);
      let total = 0;
      for (const { size } of map.values()) total += size;
      for (const [other, { size }] of map) {
        if (total <= budget) break;
        if (other === key) continue;
        map.delete(other);
        total -= size;
      }
      return value;
    }),
  };
  map.set(key, created);
  return created.promise;
}
