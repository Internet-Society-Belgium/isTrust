import { expect, test } from "vitest";
import { Finding, improve_findings, merge_findings } from "./type";

test("merge_data_array", () => {
  const array1: Finding<string>[] = [
    {
      value: "value1",
      verified: true,
      sources: [],
    },
    {
      value: "value2",
      verified: true,
      sources: [],
    },
  ];

  const array2: Finding<string>[] = [
    {
      value: "value2",
      verified: false,
      sources: [],
    },
    {
      value: "value3",
      verified: false,
      sources: [],
    },
  ];

  expect(merge_findings(array1, array2)).toStrictEqual([
    {
      value: "value1",
      verified: true,
      sources: [],
    },
    {
      value: "value2",
      verified: true,
      sources: [],
    },
    {
      value: "value3",
      verified: false,
      sources: [],
    },
  ] satisfies typeof array1);
});

test("improve_data_array same", () => {
  const array: Finding<string>[] = [
    {
      value: "value",
      verified: false,
      sources: [],
    },
  ];
  const data: Finding<string> = {
    value: "value",
    verified: false,
    sources: [],
  };

  expect(improve_findings(array, data)).toStrictEqual([
    {
      value: "value",
      verified: false,
      sources: [],
    },
  ] satisfies typeof array);
});

test("improve_data_array better verification", () => {
  const array: Finding<string>[] = [
    {
      value: "value",
      verified: false,
      sources: [],
    },
  ];
  const data: Finding<string> = {
    value: "value",
    verified: true,
    sources: [],
  };

  expect(improve_findings(array, data)).toStrictEqual([
    {
      value: "value",
      sources: [],
      verified: true,
    },
  ] satisfies typeof array);
});

test("improve_data_array worst verification", () => {
  const array: Finding<string>[] = [
    {
      value: "value",
      verified: true,
      sources: [],
    },
  ];
  const data: Finding<string> = {
    value: "value",
    verified: false,
    sources: [],
  };

  expect(improve_findings(array, data)).toStrictEqual([
    {
      value: "value",
      sources: [],
      verified: true,
    },
  ] satisfies typeof array);
});

test("improve_data_array add link", () => {
  const array: Finding<string>[] = [
    {
      value: "value",
      verified: true,
      sources: [
        {
          organization: "organization",
          links: ["http://link1/path1"],
        },
      ],
    },
  ];
  const data: Finding<string> = {
    value: "value",
    verified: true,
    sources: [
      {
        organization: "organization",
        links: ["http://link1/path2"],
      },
    ],
  };

  expect(improve_findings(array, data)).toStrictEqual([
    {
      value: "value",
      verified: true,
      sources: [
        {
          organization: "organization",
          links: ["http://link1/path1", "http://link1/path2"],
        },
      ],
    },
  ] satisfies typeof array);
});

test("improve_data_array same link", () => {
  const array: Finding<string>[] = [
    {
      value: "value",
      verified: true,
      sources: [
        {
          organization: "organization",
          links: ["link"],
        },
      ],
    },
  ];
  const data: Finding<string> = {
    value: "value",
    verified: true,
    sources: [
      {
        organization: "organization",
        links: ["link"],
      },
    ],
  };

  expect(improve_findings(array, data)).toStrictEqual([
    {
      value: "value",
      verified: true,
      sources: [
        {
          organization: "organization",
          links: ["link"],
        },
      ],
    },
  ] satisfies typeof array);
});

test("improve_data_array different organisation", () => {
  const array: Finding<string>[] = [
    {
      value: "value",
      verified: true,
      sources: [
        {
          organization: "organization1",
          links: ["link"],
        },
      ],
    },
    {
      value: "value",
      verified: true,
      sources: [
        {
          organization: "organization2",
          links: ["link"],
        },
      ],
    },
  ];
  const data: Finding<string> = {
    value: "value",
    verified: true,
    sources: [
      {
        organization: "organization1",
        links: ["link"],
      },
    ],
  };

  expect(improve_findings(array, data)).toStrictEqual([
    {
      value: "value",
      verified: true,
      sources: [
        {
          organization: "organization1",
          links: ["link"],
        },
      ],
    },
    {
      value: "value",
      verified: true,
      sources: [
        {
          organization: "organization2",
          links: ["link"],
        },
      ],
    },
  ] satisfies typeof array);
});

test("improve_data_array add country", () => {
  const array: Finding<string>[] = [
    {
      value: "value",
      verified: true,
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
    verified: true,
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
      verified: true,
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
      verified: true,
      sources: [{ organization: "organization1", links: [] }],
    },
  ];
  const data: Finding<string> = {
    value: "value",
    verified: true,
    sources: [{ organization: "organization2", links: [] }],
  };

  expect(improve_findings(array, data)).toStrictEqual([
    {
      value: "value",
      verified: true,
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
      verified: true,
      sources: [{ organization: "org", country: "BE", links: [] }],
    },
  ];
  const data: Finding<string> = {
    value: "value",
    verified: true,
    sources: [{ organization: "org", country: "FR", links: [] }],
  };

  expect(improve_findings(array, data)).toStrictEqual([
    {
      value: "value",
      verified: true,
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
      verified: true,
      sources: [{ organization: "org", country: "BE", links: [] }],
    },
  ];
  const data: Finding<string> = {
    value: "value",
    verified: true,
    sources: [{ organization: "org", links: ["link"] }],
  };

  expect(improve_findings(array, data)).toStrictEqual([
    {
      value: "value",
      verified: true,
      sources: [{ organization: "org", country: "BE", links: ["link"] }],
    },
  ] satisfies typeof array);
});

test("improve_findings keeps two distinct sources", () => {
  const findings: Finding<string>[] = [
    {
      value: "BE",
      sources: [{ organization: "A", links: [] }],
    },
  ];

  const merged = improve_findings(findings, {
    value: "BE",
    sources: [{ organization: "B", links: [] }],
  });

  expect(merged[0]?.sources.map((s) => s.organization)).toStrictEqual([
    "A",
    "B",
  ]);
});

test("improve_findings unions meta values per key", () => {
  // Bank of America: the US is both its office and where it is incorporated.
  const findings: Finding<string>[] = [
    { value: "US", sources: [], meta: { role: ["office"] } },
  ];

  improve_findings(findings, {
    value: "US",
    sources: [],
    meta: { role: ["incorporated", "office"] },
  });

  expect(findings[0]?.meta).toStrictEqual({ role: ["office", "incorporated"] });
});

test("improve_findings keeps meta keys apart", () => {
  const findings: Finding<string>[] = [
    { value: "US", sources: [], meta: { role: ["office"] } },
  ];

  improve_findings(findings, {
    value: "US",
    sources: [],
    meta: { region: ["north"] },
  });

  expect(findings[0]?.meta).toStrictEqual({
    role: ["office"],
    region: ["north"],
  });
});
