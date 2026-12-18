import { JSX } from "solid-js";

// A titled part of the brief. `overlay` covers its content.
export function Frame(props: {
  title: string;
  children: JSX.Element;
  overlay?: JSX.Element;
}) {
  return (
    <>
      <div class="align-center flex w-full items-center text-center">
        <div class="border-border w-full border-t border-solid" />
        <div class="mx-3 flex font-medium whitespace-nowrap">
          <span class="text-sm">{props.title}</span>
        </div>
        <div class="border-border w-full border-t border-solid" />
      </div>

      <div class="relative">
        {props.children}

        {props.overlay}
      </div>
    </>
  );
}
