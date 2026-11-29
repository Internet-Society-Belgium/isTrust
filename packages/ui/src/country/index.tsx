import * as common from "@istrust/common";
import i18n from "@istrust/i18n";
import { Match, Resource, Switch } from "solid-js";
import { IconMapPin } from "../icon";
import { ListAdditionalItem } from "../list";
import { SectionItem } from "../section";
import { Source } from "../source";
import { Flag } from "./flag";
import { create_is_proxy_country, sort_countries } from "./proxy";

// A Record, so a new CountryRole without a label fails the type check.
// eslint-disable-next-line no-unused-vars
const ROLE_LABELS: Record<common.CountryRole, (lang: string) => string> = {
  office: (lang) => i18n("Office", lang),
  incorporated: (lang) => i18n("Place of incorporation", lang),
};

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
      ...(props.meta ?? []).map((role) => ROLE_LABELS[role](props.lang)),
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

// The "Country of residence" row, shared by the website and the extension.
export function SectionItemCountry(props: {
  base?: string;
  lang: string;
  certificate?: common.Information<string, common.CountryRole>[];
  whois: Resource<common.WHOISData | undefined>;
  cache: common.InformationCache;
}) {
  // The resource object is stable; only its value changes.
  // eslint-disable-next-line solid/reactivity
  const isProxyCountry = create_is_proxy_country(props.whois, props.cache);

  return (
    <SectionItem
      testid="country"
      base={props.base}
      lang={props.lang}
      title={i18n("Country of residence", props.lang)}
      description={<>{i18n("Country of residence", props.lang)}</>}
      prefix={<IconMapPin />}
      informations={sort_countries(
        common.merge_informations(props.certificate, props.whois()?.countries),
        isProxyCountry,
      )}
      suffix={(country) => <Source lang={props.lang} information={country} />}
    >
      {(country, index) => (
        <ListAdditionalItem index={index}>
          <Country
            lang={props.lang}
            value={country.value}
            meta={country.meta}
            proxy={isProxyCountry(country)}
            type="text"
          />
        </ListAdditionalItem>
      )}
    </SectionItem>
  );
}
