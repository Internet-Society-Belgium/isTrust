import i18n from "@istrust/i18n";
import { Tip } from "../tip";

// A term most readers don't know: its tip says what it means, with a link to
// read more. Marked with a dotted underline: a word is not expected to react.
export function TermDNSSEC(props: { lang: string }) {
  return (
    <Tip
      text={i18n(
        "DNSSEC signs the domain's records, so a visitor reaches the real site and not a forged copy.",
        props.lang,
      )}
      link={{
        href: i18n("https://www.dnsbelgium.be/en/secure/dnssec", props.lang),
        label: i18n("More on dnsbelgium.be", props.lang),
      }}
      tap
      focusable
      class="decoration-dimmed cursor-help rounded-sm underline decoration-dotted decoration-from-font underline-offset-2"
    >
      DNSSEC
    </Tip>
  );
}
