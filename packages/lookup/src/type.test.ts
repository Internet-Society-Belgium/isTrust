import { describe, expect, test } from "vitest";
import {
  Finding,
  improve_findings,
  improve_links,
  link_kind,
  merge_findings,
  OwnerFinding,
  same,
  Source,
} from "./type";

test("merge_data_array", () => {
  const array1: Finding<string>[] = [
    {
      value: "value1",
      sources: [],
    },
    {
      value: "value2",
      sources: [],
    },
  ];

  const array2: Finding<string>[] = [
    {
      value: "value2",
      sources: [],
    },
    {
      value: "value3",
      sources: [],
    },
  ];

  expect(merge_findings(array1, array2)).toStrictEqual([
    {
      value: "value1",
      sources: [],
    },
    {
      value: "value2",
      sources: [],
    },
    {
      value: "value3",
      sources: [],
    },
  ] satisfies typeof array1);
});

test("improve_data_array same", () => {
  const array: Finding<string>[] = [
    {
      value: "value",
      sources: [],
    },
  ];
  const data: Finding<string> = {
    value: "value",
    sources: [],
  };

  expect(improve_findings(array, data)).toStrictEqual([
    {
      value: "value",
      sources: [],
    },
  ] satisfies typeof array);
});

test("improve_data_array add link", () => {
  const array: Finding<string>[] = [
    {
      value: "value",
      sources: [
        {
          organization: "organization",
          links: [{ href: "http://link1/path1", kind: "website" }],
        },
      ],
    },
  ];
  const data: Finding<string> = {
    value: "value",
    sources: [
      {
        organization: "organization",
        links: [{ href: "http://link1/path2", kind: "website" }],
      },
    ],
  };

  expect(improve_findings(array, data)).toStrictEqual([
    {
      value: "value",
      sources: [
        {
          organization: "organization",
          links: [
            { href: "http://link1/path1", kind: "website" },
            { href: "http://link1/path2", kind: "website" },
          ],
        },
      ],
    },
  ] satisfies typeof array);
});

test("improve_data_array same link", () => {
  const array: Finding<string>[] = [
    {
      value: "value",
      sources: [
        {
          organization: "organization",
          links: [{ href: "link", kind: "website" }],
        },
      ],
    },
  ];
  const data: Finding<string> = {
    value: "value",
    sources: [
      {
        organization: "organization",
        links: [{ href: "link", kind: "website" }],
      },
    ],
  };

  expect(improve_findings(array, data)).toStrictEqual([
    {
      value: "value",
      sources: [
        {
          organization: "organization",
          links: [{ href: "link", kind: "website" }],
        },
      ],
    },
  ] satisfies typeof array);
});

test("improve_data_array different organisation", () => {
  const array: Finding<string>[] = [
    {
      value: "value",
      sources: [
        {
          organization: "organization1",
          links: [{ href: "link", kind: "website" }],
        },
      ],
    },
    {
      value: "value",
      sources: [
        {
          organization: "organization2",
          links: [{ href: "link", kind: "website" }],
        },
      ],
    },
  ];
  const data: Finding<string> = {
    value: "value",
    sources: [
      {
        organization: "organization1",
        links: [{ href: "link", kind: "website" }],
      },
    ],
  };

  expect(improve_findings(array, data)).toStrictEqual([
    {
      value: "value",
      sources: [
        {
          organization: "organization1",
          links: [{ href: "link", kind: "website" }],
        },
      ],
    },
    {
      value: "value",
      sources: [
        {
          organization: "organization2",
          links: [{ href: "link", kind: "website" }],
        },
      ],
    },
  ] satisfies typeof array);
});

test("improve_data_array add country", () => {
  const array: Finding<string>[] = [
    {
      value: "value",
      sources: [
        {
          organization: "org",
          links: [],
        },
      ],
    },
  ];
  const data: Finding<string> = {
    value: "value",
    sources: [
      {
        organization: "org",
        country: "country",
        links: [],
      },
    ],
  };

  expect(improve_findings(array, data)).toStrictEqual([
    {
      value: "value",
      sources: [
        {
          organization: "org",
          country: "country",
          links: [],
        },
      ],
    },
  ] satisfies typeof array);
});

test("improve_data_array add source from another organization", () => {
  const array: Finding<string>[] = [
    {
      value: "value",
      sources: [{ organization: "organization1", links: [] }],
    },
  ];
  const data: Finding<string> = {
    value: "value",
    sources: [{ organization: "organization2", links: [] }],
  };

  expect(improve_findings(array, data)).toStrictEqual([
    {
      value: "value",
      sources: [
        { organization: "organization1", links: [] },
        { organization: "organization2", links: [] },
      ],
    },
  ] satisfies typeof array);
});

test("improve_data_array add source from another country", () => {
  const array: Finding<string>[] = [
    {
      value: "value",
      sources: [{ organization: "org", country: "BE", links: [] }],
    },
  ];
  const data: Finding<string> = {
    value: "value",
    sources: [{ organization: "org", country: "FR", links: [] }],
  };

  expect(improve_findings(array, data)).toStrictEqual([
    {
      value: "value",
      sources: [
        { organization: "org", country: "BE", links: [] },
        { organization: "org", country: "FR", links: [] },
      ],
    },
  ] satisfies typeof array);
});

test("improve_data_array source without country matches", () => {
  const array: Finding<string>[] = [
    {
      value: "value",
      sources: [{ organization: "org", country: "BE", links: [] }],
    },
  ];
  const data: Finding<string> = {
    value: "value",
    sources: [
      { organization: "org", links: [{ href: "link", kind: "website" }] },
    ],
  };

  expect(improve_findings(array, data)).toStrictEqual([
    {
      value: "value",
      sources: [
        {
          organization: "org",
          country: "BE",
          links: [{ href: "link", kind: "website" }],
        },
      ],
    },
  ] satisfies typeof array);
});

test("merge_findings leaves its inputs unchanged", () => {
  const array1: OwnerFinding<string>[] = [
    {
      value: "value1",
      sources: [
        {
          organization: "Org",
          links: [{ href: "https://a.example/1", kind: "website" }],
        },
      ],
    },
  ];

  const array2: OwnerFinding<string>[] = [
    {
      value: "value1",
      sources: [
        {
          organization: "Org",
          country: "BE",
          links: [{ href: "https://b.example/1", kind: "website" }],
        },
        { organization: "Other", links: [] },
      ],
    },
    {
      value: "value1",
      sources: [
        {
          organization: "CA",
          links: [],
          verification: "identity",
        },
      ],
      labels: [{ id: "proxy" }],
    },
  ];

  const before1 = structuredClone(array1);
  const before2 = structuredClone(array2);

  merge_findings(array1, array2);

  expect(array1).toStrictEqual(before1);
  expect(array2).toStrictEqual(before2);
});

test("merge keeps the strictest verification of the same source", () => {
  const declared: OwnerFinding<string>[] = [
    { value: "Org", sources: [{ organization: "CA", links: [] }] },
  ];
  const identity: OwnerFinding<string>[] = [
    {
      value: "org",
      sources: [
        {
          organization: "CA",
          links: [],
          verification: "identity",
        },
      ],
    },
  ];
  const legitimacy: OwnerFinding<string>[] = [
    {
      value: "ORG",
      sources: [
        {
          organization: "CA",
          links: [],
          verification: "legitimacy",
        },
      ],
    },
  ];

  const expected = [
    {
      value: "Org",
      sources: [
        {
          organization: "CA",
          links: [],
          verification: "legitimacy",
        },
      ],
    },
  ];

  const merged = merge_findings(merge_findings(declared, legitimacy), identity);
  expect(merged).toStrictEqual(expected);
  expect(
    merge_findings(merge_findings(declared, identity), legitimacy),
  ).toStrictEqual(expected);
});

test("merge keeps a declared source next to a verifying one", () => {
  const rdap: OwnerFinding<string>[] = [
    { value: "Org", sources: [{ organization: "Registry", links: [] }] },
  ];
  const certificate: OwnerFinding<string>[] = [
    {
      value: "Org",
      sources: [
        {
          organization: "CA",
          links: [],
          verification: "identity",
        },
      ],
    },
  ];

  expect(merge_findings(certificate, rdap)).toStrictEqual([
    {
      value: "Org",
      sources: [
        {
          organization: "CA",
          links: [],
          verification: "identity",
        },
        { organization: "Registry", links: [] },
      ],
    },
  ]);
});

test("merge combines labels once per id", () => {
  const array1: Finding<string>[] = [
    { value: "Org", sources: [], labels: [{ id: "proxy" }] },
  ];
  const array2: Finding<string>[] = [
    {
      value: "org",
      sources: [],
      labels: [{ id: "proxy" }, { id: "privacy" }],
    },
  ];

  expect(merge_findings(array1, array2)).toStrictEqual([
    {
      value: "Org",
      sources: [],
      labels: [{ id: "proxy" }, { id: "privacy" }],
    },
  ]);
});

test("merge adds labels to a finding that had none", () => {
  expect(
    merge_findings<string, Source>(
      [{ value: "Org", sources: [] }],
      [
        {
          value: "Org",
          sources: [],
          labels: [{ id: "privacy" }],
        },
      ],
    ),
  ).toStrictEqual([{ value: "Org", sources: [], labels: [{ id: "privacy" }] }]);
});

test("a plain source has no verification", () => {
  const source: Source = {
    organization: "Registry",
    links: [],
    // @ts-expect-error: only an owner source carries a verification
    verification: "identity",
  };
  expect(source.organization).toBe("Registry");
});

describe("same", () => {
  test.each([
    ["José", "Jose"],
    ["S.A.", "SA"],
    ["Coca-Cola", "Coca Cola"],
    ["Shop & Co", "Shop  Co"],
    ["Straße", "Strasse"],
    ["Łukasz", "Lukasz"],
    ["ΟΔΟΣ", "οδοσ"],
  ])("%s is %s", (a, b) => {
    expect(same(a, b)).toBe(true);
  });

  test.each([
    ["Газпром", "Роснефть"],
    ["किताब", "कताब"],
    ["Shop БВ", "Shop BV"],
  ])("%s is not %s", (a, b) => {
    expect(same(a, b)).toBe(false);
  });

  test("compares other values as they are", () => {
    const value = ["a"];
    expect(same(value, value)).toBe(true);
    expect(same(["a"], ["a"])).toBe(false);
    expect(same(1, "1")).toBe(false);
  });
});

describe("improve_links", () => {
  const link = (href: string) => ({ href, kind: "website" as const });

  test("merges a link with or without www.", () => {
    expect(
      improve_links(
        [link("https://gandi.net/")],
        link("https://www.gandi.net/"),
      ),
    ).toStrictEqual([link("https://gandi.net/")]);
  });

  test("merges a link over http and https", () => {
    expect(
      improve_links([link("http://gandi.net/")], link("https://gandi.net/")),
    ).toStrictEqual([link("http://gandi.net/")]);
  });

  test("keeps the first kind", () => {
    expect(
      improve_links([{ href: "https://gandi.net/", kind: "website" }], {
        href: "https://gandi.net/",
        kind: "service",
      }),
    ).toStrictEqual([{ href: "https://gandi.net/", kind: "website" }]);
  });

  test("adds another page of the same host", () => {
    expect(
      improve_links(
        [link("https://gandi.net/")],
        link("https://gandi.net/domains"),
      ),
    ).toStrictEqual([
      link("https://gandi.net/"),
      link("https://gandi.net/domains"),
    ]);
  });

  test("adds another host", () => {
    expect(
      improve_links(
        [link("https://gandi.net/")],
        link("https://shop.gandi.net/"),
      ),
    ).toStrictEqual([
      link("https://gandi.net/"),
      link("https://shop.gandi.net/"),
    ]);
  });
});

describe("link_kind", () => {
  test.each([
    "https://www.gandi.net/",
    "https://dns4all.eu",
    "https://www.dnsbelgium.be/en",
    "https://example.com/fr-be/",
    "https://example.com/index.html",
  ])("%s is a website", (href) => {
    expect(link_kind(href)).toBe("website");
  });

  test.each([
    "https://joindns4.eu/for-public",
    "https://one.one.one.one/dns/",
    "https://crt.sh/?q=istrust.org",
    "not a url",
  ])("%s is a service", (href) => {
    expect(link_kind(href)).toBe("service");
  });
});
