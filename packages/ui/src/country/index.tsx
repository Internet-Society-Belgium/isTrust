import * as common from "@istrust/common";
import i18n from "@istrust/i18n";
import { createResource, Match, Resource, Switch } from "solid-js";
import { Flag } from "./flag";

type Whois = Awaited<ReturnType<typeof common.get_whois_data>>;

const proxy_checks = new Map<string, Promise<boolean>>();

// One whois-proxy lookup per name, shared by the rows and the country check.
export function check_whois_proxy(
  name: string,
  cache: common.InformationCache,
) {
  let check = proxy_checks.get(name);
  if (check === undefined) {
    check = common.is_whois_proxy(name, cache);
    proxy_checks.set(name, check);
  }
  return check;
}

// Country of the proxy: whois gives it and the whois owner (organization, or
// name when there is none) is a proxy service.
export function create_is_proxy_country(
  whois: Resource<Whois | undefined>,
  cache: common.InformationCache,
) {
  const ready = () => (whois.state === "ready" ? whois() : undefined);

  const [proxyOwner] = createResource(ready, async (data) => {
    const owners =
      data.organizations.length > 0 ? data.organizations : data.individuals;
    const results = await Promise.all(
      owners.map((owner) => check_whois_proxy(owner.value, cache)),
    );
    return results.some((result) => result);
  });

  return (country: common.Information<string>) =>
    proxyOwner.state === "ready" &&
    proxyOwner() &&
    ready()?.countries.some((c) => c.value === country.value) === true;
}

// Stable: verified first, then unverified, then the proxy's.
export function sort_countries<M>(
  countries: common.Information<string, M>[] | undefined,
  // eslint-disable-next-line no-unused-vars
  is_proxy: (country: common.Information<string, M>) => boolean,
) {
  if (countries === undefined) return;

  const rank = (country: common.Information<string, M>) => {
    if (is_proxy(country)) return 2;
    if (country.verified === true) return 0;
    return 1;
  };

  return [...countries].sort((a, b) => rank(a) - rank(b));
}

export function Country(props: {
  lang: string;
  type: "text" | "icon";
  value: string;
  meta?: common.CountryRole[];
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

  // Native tooltip: proxy warning, country name, then one line per role.
  const title = () =>
    [
      ...(props.proxy === true
        ? [i18n("Proxy country, not owner's", props.lang)]
        : []),
      getRegionName(props.value, props.lang),
      ...(props.meta ?? []).map((role) =>
        role === "office"
          ? i18n("Office", props.lang)
          : i18n("Place of incorporation", props.lang),
      ),
    ].join("\n");

  return (
    <Switch>
      <Match when={props.type === "text"}>
        <span
          class={props.proxy === true ? "text-bad" : undefined}
          title={title()}
        >
          {getRegionName(props.value, props.lang)}
        </span>
      </Match>
      <Match when={props.type === "icon"}>
        <div title={title()}>
          <Flag code={props.value} />
        </div>
      </Match>
    </Switch>
  );
}
