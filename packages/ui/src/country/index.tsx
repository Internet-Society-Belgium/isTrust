import * as common from "@istrust/common";
import i18n from "@istrust/i18n";
import { Match, Switch } from "solid-js";
import { Flag } from "./flag";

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

  const name = () => getRegionName(props.value, props.lang);

  // What the name doesn't already say: the proxy warning, then the roles.
  const details = () =>
    [
      ...(props.proxy === true
        ? [i18n("Proxy country, not owner's", props.lang)]
        : []),
      ...((props.meta ?? []).length > 0
        ? [i18n("Used for Offices and Incorporation", props.lang)]
        : []),
    ].join(" · ");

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
