// What the app lacks, said by the app: a note, or a link to where to get it.
export class UnavailableError extends Error {
  override name = "UnavailableError";
  readonly description: string;
  readonly link: string | undefined;

  constructor(description: string, link?: string) {
    super(description);
    this.description = description;
    this.link = link;
  }
}

export const unavailable_error = (description: string, link?: string) =>
  new UnavailableError(description, link);
