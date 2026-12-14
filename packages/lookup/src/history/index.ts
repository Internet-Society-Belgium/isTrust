import { defineCheck, findings } from "../check";
import { keys } from "../keys";
import { Finding } from "../type";

// The visit history check. Only the extension can read the browser history, so
// it passes `read`; lookup owns the rest.
export const history_check = (
  read: (domain: string) => Promise<Finding<string[]>>,
) =>
  defineCheck({
    id: "history",
    scope: "effective",
    keys: { history: keys.domain.history },
    run: async (domain) =>
      findings([keys.domain.history, [await read(domain)]]),
  });
