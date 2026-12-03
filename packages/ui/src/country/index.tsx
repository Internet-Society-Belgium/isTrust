import * as core from "@istrust/core";
import i18n from "@istrust/i18n";
import { Match, Switch } from "solid-js";
import { Flag } from "./flag";
import { regionName } from "./name";

export function Country(props: {
  lang: string;
  type: "text" | "icon";
  value: string;
  meta?: { role?: string[] };
  proxy?: boolean;
}) {
  const name = () => regionName(props.value, props.lang);

  // One line for the roles the country has: office, incorporation, or both.
  const roleLine = () => {
    const roles = props.meta?.role ?? [];
    const hasOffice = roles.includes("office");
    const hasIncorporated = roles.includes("incorporated");
    if (hasOffice && hasIncorporated)
      return i18n(
        "Has an office and is registered in this country",
        props.lang,
      );
    if (hasOffice) return i18n("Has an office in this country", props.lang);
    if (hasIncorporated)
      return i18n("Is registered in this country", props.lang);
    return undefined;
  };

  // What the name doesn't already say: the proxy alert, then the roles.
  const details = () =>
    [
      props.proxy === true
        ? i18n("Proxy's country, not the owner's", props.lang)
        : undefined,
      roleLine(),
    ]
      .filter((line) => line !== undefined)
      .join(" · ");

  return (
    <Switch>
      <Match when={props.type === "text"}>
        <span
          class={props.proxy === true ? "text-warning" : undefined}
          title={details() === "" ? undefined : details()}
        >
          {name()}
        </span>
      </Match>
      <Match when={props.type === "icon"}>
        <div title={name()}>
          <Flag code={props.value} />
        </div>
      </Match>
    </Switch>
  );
}

// Display order, first to last.
const ORDER = ["verified", "unverified", "proxy"] as const;

// Stable: verified first, then unverified, then the proxy's.
export function sort_countries(
  countries: core.Finding<string>[] | undefined,
  proxyCodes: string[],
) {
  if (countries === undefined) return;

  const group = (country: core.Finding<string>) => {
    if (proxyCodes.includes(country.value)) return "proxy";
    if (country.verified === true) return "verified";
    return "unverified";
  };
  const rank = (country: core.Finding<string>) => ORDER.indexOf(group(country));

  return [...countries].sort((a, b) => rank(a) - rank(b));
}
