import { Accessor, Index, JSX, Show } from "solid-js";
import { IconCornerDownRight } from "../icon";
import { Overflow } from "../overflow";

// Rows are kept by position: when an item changes, its row updates in place
// (an open popover stays open) instead of being drawn again.
export function List<T extends unknown[]>(props: {
  each: T;
  // eslint-disable-next-line no-unused-vars
  children: (item: Accessor<T[number]>, index: number) => JSX.Element;
  // eslint-disable-next-line no-unused-vars
  suffix?: (item: Accessor<T[number]>) => JSX.Element;
}) {
  return (
    <Show when={props.each.length > 0}>
      <ol class="min-w-0">
        <Index each={props.each}>
          {(item, index) => (
            <li class="flex items-center gap-0.5">
              <div class="min-w-0">{props.children(item, index)}</div>
              <Show when={props.suffix}>
                {(suffix) => <>{suffix()(item)}</>}
              </Show>
            </li>
          )}
        </Index>
      </ol>
    </Show>
  );
}

export function ListAdditionalItem(props: {
  index: number;
  children: JSX.Element;
}) {
  return (
    <div class="flex min-w-0 items-center justify-center gap-1">
      <Show when={props.index > 0}>
        <div class="flex-none">
          <IconCornerDownRight />
        </div>
      </Show>

      <Overflow>{props.children}</Overflow>
    </div>
  );
}
