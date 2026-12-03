import i18n from "@istrust/i18n";
import { Match, Switch } from "solid-js";
import { Flag } from "./flag";
import { regionName } from "./name";
import { role_line } from "./role";

export { sort_countries } from "./sort";

export function Country(props: {
  lang: string;
  type: "text" | "icon";
  value: string;
  meta?: { role?: string[] };
  proxy?: boolean;
}) {
  const name = () => regionName(props.value, props.lang);

  // What the name doesn't already say: the proxy alert, then the roles.
  const details = () =>
    [
      props.proxy === true
        ? i18n("Proxy's country, not the owner's", props.lang)
        : undefined,
      role_line(props.meta?.role, props.lang),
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
