import { JSX } from "solid-js";

// A titled part of the brief.
export function Frame(props: { title: string; children: JSX.Element }) {
  return (
    <>
      <div class="align-center flex w-full items-center text-center">
        <div class="border-border w-full border-t border-solid" />
        <div class="mx-3 flex font-medium whitespace-nowrap">
          <span class="text-sm">{props.title}</span>
        </div>
        <div class="border-border w-full border-t border-solid" />
      </div>

      <div>{props.children}</div>
    </>
  );
}
