/* global setTimeout */
import * as lookup from "@istrust/lookup";
import { createRoot, createSignal } from "solid-js";
import { expect, test } from "vitest";
import { item_state } from "../../async/state";
import type { AnyCheck } from "../sections/section";
import { by_arrival, run_checks } from "./run";

const { keys } = lookup;

// Every PSL lookup misses, so the effective domain is the query itself and no
// list is downloaded.
const cache: lookup.Cache = {
  get: (key) =>
    Promise.resolve(
      key.endsWith("#lastUpdate") ? new Date().toISOString() : undefined,
    ),
  set: () => Promise.resolve(),
  clear: () => Promise.resolve(),
};
const env: lookup.Env = { cache, canBypassCORS: false };

// A check that answers when the test says so, by default with the owner's
// organization.
function held(
  id: string,
  key: lookup.Key<lookup.Finding<string>> = keys.owner.organization,
) {
  // eslint-disable-next-line no-unused-vars
  const answers: Array<(value: string[] | Error) => void> = [];
  const check: AnyCheck = {
    id,
    scope: "effective",
    keys: { value: key },
    run: () =>
      new Promise((resolve, reject) => {
        answers.push((value) => {
          if (value instanceof Error) {
            reject(value);
            return;
          }
          resolve(
            lookup.findings([
              key,
              value.map((name) => ({
                value: name,
                sources: [{ organization: id, links: [] }],
              })),
            ]),
          );
        });
      }),
  };
  // Answers the last run, once it has started.
  const answer = async (value: string[] | Error) => {
    await tick();
    answers.at(-1)?.(value);
    await tick();
  };
  return { check, answer, runs: () => answers.length };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function brief(all: AnyCheck[], query: string | undefined) {
  return createRoot((dispose) => {
    const [text, setText] = createSignal<string | undefined>(query);
    const model = run_checks(text, env, all);
    const item = model.item(keys.owner.organization);
    return {
      model,
      setText,
      dispose,
      values: () => item.findings.map((finding) => finding.value),
      state: () => item_state(item.checks),
    };
  });
}

test("by_arrival keeps the earlier order and puts new items after it", () => {
  expect(by_arrival([], ["a", "b"])).toStrictEqual(["a", "b"]);
  expect(by_arrival(["b"], ["a", "b"])).toStrictEqual(["b", "a"]);
  expect(by_arrival(["b", "a"], ["a"])).toStrictEqual(["a"]);
});

test("a check that resolves later adds its values after the ones shown", async () => {
  const whois = held("whois");
  const certificate = held("certificate");
  const b = brief([whois.check, certificate.check], "example.org");

  await certificate.answer(["B"]);
  expect(b.values()).toStrictEqual(["B"]);
  expect(b.state()).toStrictEqual({ state: "ready", more: true });

  await whois.answer(["A", "B"]);
  expect(b.values()).toStrictEqual(["B", "A"]);
  expect(b.state()).toStrictEqual({ state: "ready", more: false });
  b.dispose();
});

test("a reload keeps the values and their order until the checks answer again", async () => {
  const whois = held("whois");
  const certificate = held("certificate");
  const b = brief([whois.check, certificate.check], "example.org");
  await certificate.answer(["B"]);
  await whois.answer(["A"]);

  b.model.reload();
  await tick();
  expect(whois.runs()).toBe(2);
  expect(b.values()).toStrictEqual(["B", "A"]);
  expect(b.state()).toStrictEqual({ state: "ready", more: true });

  await whois.answer(["A"]);
  await certificate.answer(["B"]);
  expect(b.values()).toStrictEqual(["B", "A"]);
  expect(b.state()).toStrictEqual({ state: "ready", more: false });
  b.dispose();
});

test("another domain drops what was found for the last one", async () => {
  const whois = held("whois");
  const b = brief([whois.check], "example.org");
  await whois.answer(["A"]);

  b.setText("example.com");
  // Before the new domain is known, not only once it is.
  expect(b.model.names()).toBeUndefined();
  expect(b.values()).toStrictEqual([]);
  expect(b.state()).toStrictEqual({ state: "loading" });

  await tick();
  expect(b.values()).toStrictEqual([]);
  expect(b.state()).toStrictEqual({ state: "loading" });

  await whois.answer(["C"]);
  expect(b.values()).toStrictEqual(["C"]);
  b.dispose();
});

test("another domain after an invalid one runs the checks", async () => {
  const whois = held("whois");
  const b = brief([whois.check], "not a domain");
  await tick();
  expect(b.model.names()).toBeUndefined();

  b.setText("example.org");
  expect(b.model.names()).toBeUndefined();
  await whois.answer(["A"]);
  expect(b.model.names()?.effective).toBe("example.org");
  expect(b.values()).toStrictEqual(["A"]);
  b.dispose();
});

test("an item fails when a check failed and none found data", async () => {
  const whois = held("whois");
  const certificate = held("certificate");
  const b = brief([whois.check, certificate.check], "example.org");

  await whois.answer(new Error("down"));
  expect(b.state()).toStrictEqual({ state: "loading" });

  await certificate.answer([]);
  expect(b.state()).toMatchObject({ state: "error", check: "whois" });
  b.dispose();

  const first = held("whois");
  const second = held("certificate");
  const both = brief([first.check, second.check], "example.org");
  await first.answer(new Error("down"));
  await second.answer(new Error("down too"));
  expect(both.state()).toMatchObject({ state: "error", check: "whois" });
  both.dispose();
});

test("a check that failed runs again for another domain", async () => {
  const whois = held("whois");
  const b = brief([whois.check], "example.org");
  await whois.answer(new Error("down"));
  expect(b.state()).toMatchObject({ state: "error", check: "whois" });

  b.setText("example.com");
  await tick();
  expect(whois.runs()).toBe(2);
  expect(b.values()).toStrictEqual([]);
  expect(b.state()).toStrictEqual({ state: "loading" });

  await whois.answer(["C"]);
  expect(b.values()).toStrictEqual(["C"]);
  b.dispose();
});

test("a key no check declares is unavailable, and no query is idle", async () => {
  const b = brief([], undefined);
  await tick();
  expect(item_state(b.model.item(keys.domain.history).checks)).toStrictEqual({
    state: "unavailable",
  });

  const whois = held("whois");
  const idle = brief([whois.check], undefined);
  await tick();
  expect(idle.state()).toStrictEqual({ state: "idle" });
  b.dispose();
  idle.dispose();
});

test("the rules' registration is pending until a check gives it", async () => {
  // eslint-disable-next-line no-unused-vars
  let answer: (value: string[]) => void = () => undefined;
  const whois: AnyCheck = {
    id: "whois",
    scope: "effective",
    keys: { registration: keys.domain.registration },
    run: () =>
      new Promise((resolve) => {
        answer = (dates) => {
          resolve(
            lookup.findings([
              keys.domain.registration,
              dates.map((value) => ({ value, sources: [] })),
            ]),
          );
        };
      }),
  };
  const b = brief([whois], "example.org");
  await tick();
  expect(b.model.context().registered).toBe("pending");

  answer(["2024-01-15"]);
  await tick();
  expect(b.model.context().registered).toStrictEqual(new Date("2024-01-15"));
  b.dispose();

  const none = brief([whois], "example.org");
  await tick();
  answer([]);
  await tick();
  expect(none.model.context().registered).toBeUndefined();
  none.dispose();
});

// A whois that gives the registration date, and a certificate that verifies.
function registration_brief() {
  const whois = held("whois", keys.domain.registration);
  const certificate = held("certificate");
  const b = brief([whois.check, certificate.check], "example.org");
  return {
    whois,
    certificate,
    b,
    registered: () => b.model.context().registered,
  };
}

test("the registration date is pending until whois first answers", async () => {
  const { whois, certificate, b, registered } = registration_brief();
  await certificate.answer(["A"]);
  expect(registered()).toBe("pending");

  await whois.answer(["2024-01-15", "2020-03-01"]);
  expect(registered()).toStrictEqual(new Date("2020-03-01"));

  b.model.reload();
  await tick();
  expect(whois.runs()).toBe(2);
  expect(registered()).toStrictEqual(new Date("2020-03-01"));
  b.dispose();
});

test("a reload keeps a registration date whois didn't find", async () => {
  const { whois, b, registered } = registration_brief();
  await whois.answer([]);
  expect(registered()).toBeUndefined();

  b.model.reload();
  await tick();
  expect(whois.runs()).toBe(2);
  expect(registered()).toBeUndefined();

  await whois.answer(["2020-03-01"]);
  expect(registered()).toStrictEqual(new Date("2020-03-01"));
  b.dispose();
});

test("a reload keeps a registration date whois failed to give", async () => {
  const { whois, b, registered } = registration_brief();
  await whois.answer(new Error("down"));
  expect(registered()).toBeUndefined();

  b.model.reload();
  await tick();
  expect(whois.runs()).toBe(2);
  expect(registered()).toBeUndefined();
  b.dispose();
});

test("another domain waits for its own registration date", async () => {
  const { whois, b, registered } = registration_brief();
  await whois.answer([]);
  expect(registered()).toBeUndefined();

  b.setText("example.com");
  expect(registered()).toBe("pending");
  await tick();
  expect(registered()).toBe("pending");

  await whois.answer(["2020-03-01"]);
  expect(registered()).toStrictEqual(new Date("2020-03-01"));
  b.dispose();
});
