import i18n from "@istrust/i18n";

export function FooterWebsiteAvailability(props: {
  base: string;
  lang: string;
  query: string | undefined;
}) {
  const href = () =>
    props.query === undefined
      ? props.base
      : `${props.base}#${encodeURIComponent(props.query)}`;

  return (
    <div class="mt-2 flex items-center justify-center">
      <p class="text-muted text-xs">
        <span>{i18n("Also available on", props.lang)} </span>
        <a href={href()} class="underline" target="_blank">
          {new URL(props.base).host}
        </a>
      </p>
    </div>
  );
}
