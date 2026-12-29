import { refuse, type Result } from "./result";
import type { LibraryDocument, Person } from "./types";

export const MOST_FILE_BYTES = 5 * 1024 * 1024;
const fileTypes =
  /^(application\/pdf|image\/.+|text\/(plain|csv|markdown)|application\/(msword|vnd\.ms-excel|vnd\.openxmlformats-officedocument\..+))$/;

export const canSeeDocument = (
  document: Pick<LibraryDocument, "scope" | "audience" | "role">,
  person: Pick<Person, "companyId" | "department" | "team" | "roles">,
): boolean =>
  (document.scope === "all" || document.scope === person.companyId) &&
  (document.audience === "" || document.audience === person.department || document.audience === person.team) &&
  (document.role === "" || person.roles.includes(document.role));

export const isSafeLink = (link: string): boolean => /^https:\/\/\S+$/.test(link) && URL.canParse(link);

export function checkDocument(input: {
  title: string;
  body: string;
  link: string;
  file: { size: number; type: string } | null;
  /** Editing a document that already has a file. */
  hasFile: boolean;
}): Result {
  const { title, body, link, file, hasFile } = input;
  if (!title.trim()) return refuse("Add a title", undefined, "title");
  if (link && !isSafeLink(link)) return refuse("Links need to start with https://", undefined, "link");
  if (!body.trim() && !link && !file && !hasFile) return refuse("Add a file, a link or some text");
  if (file && file.size > MOST_FILE_BYTES)
    return refuse("That file is over 5 MB. Choose a smaller one.", undefined, "file");
  if (file && !fileTypes.test(file.type))
    return refuse("Choose a PDF, image, text, Word or Excel file", undefined, "file");
  return { ok: true };
}
