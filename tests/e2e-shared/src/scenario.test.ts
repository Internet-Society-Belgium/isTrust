import assert from "node:assert/strict";
import { test } from "node:test";
import { record_failure, response_key, type Scenario } from "./scenario.ts";

const key = response_key("GET", "https://api.quad9.net/search/istrust.org");

const empty_scenario = (): Scenario => ({
  domain: "istrust.org",
  recorded_at: "2026-01-01T00:00:00.000Z",
  dnssec: { authenticated: false },
  responses: {},
});

await test("records a failure when nothing is recorded yet", () => {
  const scenario = empty_scenario();
  record_failure(scenario, key);
  assert.equal(scenario.responses[key]?.failed, true);
});

await test("keeps a response an earlier pass recorded", () => {
  const scenario = empty_scenario();
  const recorded = {
    status: 200,
    content_type: "application/json",
    body: "{}",
  };
  scenario.responses[key] = recorded;
  record_failure(scenario, key);
  assert.deepEqual(scenario.responses[key], recorded);
});
