import { Descriptor, key } from "../check";
import { Finding } from "../type";

export const HISTORY = {
  history: key<Finding<string[]>, "domain">("domain.history", "domain"),
};

// The visit history check. It has no `run` here: only the extension can read
// the browser history, so it supplies the run.
export const historyDescriptor: Descriptor<typeof HISTORY> = {
  id: "history",
  scope: "effective",
  keys: HISTORY,
};
