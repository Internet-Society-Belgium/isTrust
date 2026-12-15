import { keys } from "@istrust/lookup";

// The keys each view shows.
export const views = {
  owner: keys.owner,
  domain: {
    registration: keys.domain.registration,
    dnssec: keys.server.dnssec,
  },
  visit: {
    history: keys.domain.history,
  },
};
