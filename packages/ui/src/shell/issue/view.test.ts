import { describe, expect, test } from "vitest";
import { issue_view } from "./view";

const where = { lang: "en", app: { name: "website" } } as const;

const error = (name: string, message: string) =>
  Object.assign(new Error(message), { name });

describe("issue_view", () => {
  test("the user's own mistake is its message, translated", () => {
    expect(
      issue_view(error("UserError", "Invalid domain name"), where),
    ).toEqual({ kind: "message", text: "Invalid domain name" });
    expect(
      issue_view(error("UserError", "Invalid domain name"), {
        ...where,
        lang: "fr",
      }),
    ).toEqual({ kind: "message", text: "Nom de domaine invalide" });
  });

  test("an unknown user message shows as it is", () => {
    expect(issue_view(error("UserError", "Odd input"), where)).toEqual({
      kind: "message",
      text: "Odd input",
    });
  });

  test("what needs the extension links to where to get it", () => {
    expect(
      issue_view(error("FeatureRequireWebextensionError", "x"), where),
    ).toEqual({
      kind: "get",
      text: "Only available in the extension",
      href: "#_get",
    });
  });

  test("a missing feature asks for it", () => {
    const view = issue_view(error("FeatureMissingError", "No .zz"), where);
    expect(view.kind).toBe("report");
    expect(view.kind === "report" && view.href).toContain("labels=enhancement");
  });

  test.each(["SourceError", "TypeError", "Error"])(
    "a %s is reported as a bug, with the check",
    (name) => {
      const view = issue_view(error(name, "boom"), {
        ...where,
        check: "whois",
      });
      expect(view).toMatchObject({ kind: "report", text: "Unexpected error" });
      const body =
        view.kind === "report"
          ? new URL(view.href).searchParams.get("body")
          : null;
      expect(body).toContain("# Check\nwhois");
      expect(body).toContain("boom");
    },
  );

  test("what the app lacks: a link when it says where, a note otherwise", () => {
    const unavailable = (link?: string) =>
      Object.assign(error("UnavailableError", "Lacks it"), {
        description: "Lacks it",
        link,
      });
    expect(issue_view(unavailable("#_get"), where)).toEqual({
      kind: "get",
      text: "Lacks it",
      href: "#_get",
    });
    expect(issue_view(unavailable(), where)).toEqual({
      kind: "note",
      text: "Lacks it",
    });
  });
});
