import * as common from "@istrust/common";
import i18n from "@istrust/i18n";
import { Resource } from "solid-js";
import { Country } from "../country";
import { IconMapPin } from "../icon";
import { ListAdditionalItem } from "../list";
import { SectionItem } from "../section";
import { Source } from "../source";
import { create_is_whois_proxy_country, sort_countries } from "./proxy";

// The "Country of residence" row, shared by the website and the extension.
export function SectionItemCountry(props: {
  base?: string;
  lang: string;
  certificate: Resource<common.CertificateData | undefined>;
  whois: Resource<common.WHOISData | undefined>;
  cache: common.Cache;
}) {
  // The resource and the cache are stable objects; only the resource value
  // changes, and the helper reads it reactively.
  /* eslint-disable solid/reactivity */
  const isWhoisProxyCountry = create_is_whois_proxy_country(
    props.whois,
    props.cache,
  );
  /* eslint-enable solid/reactivity */

  // A country that a non-proxy source (a certificate) also gives is the owner's.
  const isProxyCountry = (
    country: common.Finding<string, common.CountryRole>,
  ) =>
    isWhoisProxyCountry(country) &&
    props.certificate()?.countries.some((c) => c.value === country.value) !==
      true;

  return (
    <SectionItem
      testid="country"
      base={props.base}
      lang={props.lang}
      title={i18n("Country of residence", props.lang)}
      description={<>{i18n("Country of residence", props.lang)}</>}
      prefix={<IconMapPin />}
      findings={sort_countries(
        common.merge_findings(
          props.certificate()?.countries,
          props.whois()?.countries,
        ),
        isProxyCountry,
      )}
      suffix={(country) => <Source lang={props.lang} finding={country} />}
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
