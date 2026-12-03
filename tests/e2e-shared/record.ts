// What `npm run record:e2e` (tests/e2e-chrome/tests/record.spec.ts) needs to
// write the scenario the offline runs replay.
export { doh_authenticated, is_doh_request } from "./doh";
export { domain, handle_common_request } from "./offline";
export { seed_random } from "./random";
export {
  record_failure,
  response_key,
  save_scenario,
  type RecordedResponse,
  type Scenario,
} from "./scenario";
