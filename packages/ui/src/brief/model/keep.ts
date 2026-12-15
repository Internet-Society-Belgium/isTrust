import * as lookup from "@istrust/lookup";

// `next`, with each finding that did not change replaced by the previous
// object. `For` compares by reference: a row whose finding is the same is not
// drawn again (and its open popover not closed) when another check resolves.
export function keep(previous: lookup.Findings, next: lookup.Findings) {
  return lookup.findings(
    ...next.entries().map(([key, values]): [typeof key, unknown[]] => {
      const known = new Map(
        previous.get(key).map((value) => [JSON.stringify(value), value]),
      );
      return [
        key,
        values.map((value) => known.get(JSON.stringify(value)) ?? value),
      ];
    }),
  );
}
