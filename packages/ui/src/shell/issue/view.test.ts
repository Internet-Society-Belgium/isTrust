import { describe, expect, test } from "vitest";
import { unavailable_error } from "./unavailable";
import { issue_view } from "./view";

const env = { lang: "en", app: { name: "website" } } as const;

const error = (name: string, message: string) =>
  Object.assign(new Error(message), { name });

describe("issue_view", () => {
  test("the user's own mistake is its message, translated", () => {
    expect(issue_view(error("UserError", "Invalid domain name"), env)).toEqual({
      kind: "message",
      text: "Invalid domain name",
    });
    expect(
      issue_view(error("UserError", "Invalid domain name"), {
        ...env,
        lang: "fr",
      }),
    ).toEqual({ kind: "message", text: "Nom de domaine invalide" });
  });

  test("what needs the extension links to where to get it", () => {
    expect(
      issue_view(error("FeatureRequireWebextensionError", "x"), env),
    ).toEqual({
      kind: "get",
      text: "Only available in the extension",
      href: "#_get",
    });
  });

  test("a missing feature asks for it", () => {
    const view = issue_view(error("FeatureMissingError", "No .zz"), env);
    expect(view.kind).toBe("report");
    expect(view.kind === "report" && view.href).toContain("labels=enhancement");
  });

  test.each(["SourceError", "TypeError", "Error"])(
    "a %s is reported as a bug, with the check",
    (name) => {
      const view = issue_view(error(name, "boom"), {
        ...env,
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
    const unavailable = (link?: string) => unavailable_error("Lacks it", link);
    expect(issue_view(unavailable("#_get"), env)).toEqual({
      kind: "get",
      text: "Lacks it",
      href: "#_get",
    });
    expect(issue_view(unavailable(), env)).toEqual({
      kind: "note",
      text: "Lacks it",
    });
  });
});
