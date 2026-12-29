import { isEmail } from "./accounts";
import { parseCsv } from "./csv";
import { refuse, type Result } from "./result";
import type { Id, Person } from "./types";

const MOST_ROWS = 500;
export const MOST_CSV_BYTES = 1024 * 1024;
const TITLE = "File not checked";

/** Names people use for each column, once capitals and spaces are evened out. */
const columns = {
  firstName: ["first_name"],
  lastName: ["last_name"],
  email: ["email", "email_address"],
  department: ["department"],
  employeeId: ["employee_id", "company_employee_identifier"],
  team: ["team", "group", "group/team"],
} as const;
type ImportValues = Record<keyof typeof columns, string>;

export type ImportProblem =
  | "Name is missing"
  | "Email isn’t valid"
  | "Already in your directory"
  | "Email is used by another account"
  | "Repeated in this file";
export interface ImportRow {
  /** As a spreadsheet numbers it: the headings are row 1. */
  number: number;
  values: ImportValues;
  problem: ImportProblem | null;
}

export function checkPeopleCsv(
  text: string,
  people: readonly Pick<Person, "email" | "companyId">[],
  companyId: Id,
): Result<{ rows: ImportRow[] }> {
  if (new Blob([text]).size > MOST_CSV_BYTES) return refuse("That file is over 1 MB. Choose a smaller one.", TITLE);
  const [headings = [], ...lines] = parseCsv(text);
  const names = headings.map((heading) => heading.toLowerCase().replace(/\s+/g, "_"));
  const indexOf = (key: keyof ImportValues) =>
    names.findIndex((name) => (columns[key] as readonly string[]).includes(name));
  if (indexOf("firstName") < 0 || indexOf("lastName") < 0 || indexOf("email") < 0)
    return refuse("The first row needs first_name, last_name and email", TITLE);
  if (!lines.length) return refuse("There are no rows under the headings", TITLE);
  if (lines.length > MOST_ROWS) return refuse("Import up to 500 rows at a time", TITLE);

  const accounts = new Map(people.map((person) => [person.email.toLowerCase(), person.companyId]));
  const seen = new Set<string>();
  const rows = lines.map((cells, index): ImportRow => {
    const read = (key: keyof ImportValues) => cells[indexOf(key)] ?? "";
    const values: ImportValues = {
      firstName: read("firstName"),
      lastName: read("lastName"),
      email: read("email"),
      department: read("department"),
      employeeId: read("employeeId"),
      team: read("team"),
    };
    const email = values.email.toLowerCase();
    let problem: ImportProblem | null = null;
    if (!values.firstName || !values.lastName) problem = "Name is missing";
    else if (!isEmail(email)) problem = "Email isn’t valid";
    else if (accounts.has(email))
      problem = accounts.get(email) === companyId ? "Already in your directory" : "Email is used by another account";
    else if (seen.has(email)) problem = "Repeated in this file";
    else seen.add(email);
    return { number: index + 2, values, problem };
  });
  return { ok: true, rows };
}
