// The one list of the oldest browsers isTrust supports (ADR-0008).
export const browsers = {
  chrome: "98",
  edge: "98",
  firefox: "115",
  safari: "15.4",
  ios: "15.4",
};

export const build_target = Object.entries(browsers).map(
  ([browser, version]) => `${browser}${version}`,
);

export const browserslist = Object.entries(browsers).map(
  ([browser, version]) =>
    `${browser === "ios" ? "ios_saf" : browser} >= ${version}`,
);
