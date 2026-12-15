import i18n from "@istrust/i18n";
import { keys } from "@istrust/lookup";
import { useContext } from "solid-js";
import { EnvContext, EvidenceRow } from "../../evidence";
import { Country } from "../../kit/country";
import { IconBriefcase, IconMapPin, IconUser } from "../../kit/icon";
import { ListAdditionalItem } from "../../kit/list";
import { defineItem, type Section } from "./section";

const individual = defineItem({
  testid: "individual",
  shows: keys.owner.individual,
  title: (lang) => i18n("Individual name", lang),
  Icon: IconUser,
  Content: (props) => (
    <ListAdditionalItem index={props.index}>
      <EvidenceRow finding={props.finding} rules={["owner.proxy-individual"]}>
        {props.finding.value}
      </EvidenceRow>
    </ListAdditionalItem>
  ),
});

const organization = defineItem({
  testid: "organization",
  shows: keys.owner.organization,
  title: (lang) => i18n("Organization name", lang),
  Icon: IconBriefcase,
  Content: (props) => (
    <ListAdditionalItem index={props.index}>
      <EvidenceRow
        finding={props.finding}
        rules={["owner.privacy-organization", "owner.proxy-organization"]}
      >
        {props.finding.value}
      </EvidenceRow>
    </ListAdditionalItem>
  ),
});

const country = defineItem({
  testid: "country",
  shows: keys.owner.country,
  title: (lang) => i18n("Country of residence", lang),
  Icon: IconMapPin,
  Content: (props) => {
    const env = useContext(EnvContext);
    return (
      <ListAdditionalItem index={props.index}>
        <Country lang={env.lang} value={props.finding.value} type="text" />
      </ListAdditionalItem>
    );
  },
});

export const owner: Section = {
  title: (lang) => i18n("Owner", lang),
  items: [individual, organization, country],
};
