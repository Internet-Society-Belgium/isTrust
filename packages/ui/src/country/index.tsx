import * as core from "@istrust/core";
import i18n from "@istrust/i18n";
import { Match, Switch } from "solid-js";
import { Flag } from "./flag";

export function Country(props: {
  lang: string;
  type: "text" | "icon";
  value: string;
  meta?: core.CountryRole[];
  proxy?: boolean;
}) {
  const getRegionName = (code: string, lang: string) => {
    try {
      const regionNames = new Intl.DisplayNames(lang, { type: "region" });

      const name = regionNames.of(code);
      if (name === undefined) return code;

      return name;
    } catch {
      return code;
    }
  };

  const name = () => getRegionName(props.value, props.lang);

  // One line for the roles the country has: office, incorporation, or both.
  const roleLine = () => {
    const hasOffice = props.meta?.includes("office") === true;
    const hasIncorporated = props.meta?.includes("incorporated") === true;
    if (hasOffice && hasIncorporated)
      return i18n("Used for Offices and Incorporation", props.lang);
    if (hasOffice) return i18n("Used for Offices", props.lang);
    if (hasIncorporated) return i18n("Used for Incorporation", props.lang);
    return undefined;
  };

  // What the name doesn't already say: the proxy warning, then the roles.
  const details = () =>
    [
      props.proxy === true
        ? i18n("Proxy country, not owner's", props.lang)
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

type CountryFinding = core.Finding<string, core.CountryRole>;

// A country is the proxy's when whois gives it, the whois owner is a proxy
// service, and no non-proxy source (a certificate) gives it too.
export function is_proxy_country(
  country: CountryFinding,
  context: {
    ownerIsProxy: boolean;
    whoisCountries?: CountryFinding[];
    certificateCountries?: CountryFinding[];
  },
) {
  const listed = (countries?: CountryFinding[]) =>
    countries?.some((c) => c.value === country.value) === true;

  return (
    context.ownerIsProxy &&
    listed(context.whoisCountries) &&
    !listed(context.certificateCountries)
  );
}

// Display order, first to last.
const ORDER = ["verified", "unverified", "proxy"] as const;

// Stable: verified first, then unverified, then the proxy's.
export function sort_countries(
  countries: CountryFinding[] | undefined,
  // eslint-disable-next-line no-unused-vars
  isProxy: (country: CountryFinding) => boolean,
) {
  if (countries === undefined) return;

  const group = (country: CountryFinding) => {
    if (isProxy(country)) return "proxy";
    if (country.verified === true) return "verified";
    return "unverified";
  };
  const rank = (country: CountryFinding) => ORDER.indexOf(group(country));

  return [...countries].sort((a, b) => rank(a) - rank(b));
}
