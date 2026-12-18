import i18n from "@istrust/i18n";
import { keys } from "@istrust/lookup";
import { Country } from "../../kit/country";
import { IconBriefcase, IconMapPin, IconUser } from "../../kit/icon";
import { ListAdditionalItem } from "../../kit/list";
import { defineItem, type Section } from "./section";

const individual = defineItem({
  testid: "individual",
  shows: keys.owner.individual,
  rules: [
    "owner.proxy-individual",
    "owner.outdated-individual",
    "owner.not-confirmed-individual",
  ],
  title: (lang) => i18n("Individual name", lang),
  Icon: IconUser,
  Content: (props) => (
    <ListAdditionalItem index={props.index}>
      {props.finding.value}
    </ListAdditionalItem>
  ),
});

const organization = defineItem({
  testid: "organization",
  shows: keys.owner.organization,
  rules: [
    "owner.privacy-organization",
    "owner.proxy-organization",
    "owner.outdated-organization",
    "owner.not-confirmed-organization",
  ],
  title: (lang) => i18n("Organization name", lang),
  Icon: IconBriefcase,
  Content: (props) => (
    <ListAdditionalItem index={props.index}>
      {props.finding.value}
    </ListAdditionalItem>
  ),
});

const country = defineItem({
  testid: "country",
  shows: keys.owner.country,
  title: (lang) => i18n("Country of residence", lang),
  Icon: IconMapPin,
  Content: (props) => (
    <ListAdditionalItem index={props.index}>
      <Country lang={props.lang} value={props.finding.value} type="text" />
    </ListAdditionalItem>
  ),
});

export const owner: Section = {
  title: (lang) => i18n("Owner", lang),
  items: [individual, organization, country],
};
