import { Descriptor } from "../check";
import { keys } from "../keys";

const historyKeys = { history: keys.domain.history };

// The visit history check. It has no `run` here: only the extension can read
// the browser history, so it supplies the run.
export const historyDescriptor: Descriptor<typeof historyKeys> = {
  id: "history",
  scope: "effective",
  keys: historyKeys,
};
