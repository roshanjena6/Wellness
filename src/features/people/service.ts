import { getNow } from "@/data/stores/clockStore";
import { getData } from "@/data/stores/dataStore";
import { toCsv } from "@/domain/csv";
import {
  changePerson,
  checkPerson,
  importPeople,
  INVITED_AT_ONCE,
  invitePerson,
  peopleTable,
  rolesFrom,
  sendInvitation,
  switchDeactivated,
  type PersonDetails,
} from "@/domain/people";
import { checkPeopleCsv, MOST_CSV_BYTES, type ImportRow } from "@/domain/peopleImport";
import { checkDeactivation } from "@/domain/permissions";
import { peopleOf } from "@/domain/groups";
import { refuse, type Result } from "@/domain/result";
import type { Id, Person } from "@/domain/types";
import { changeAndRecord, companyAdmin, type Admin } from "../admin";

const admin = () => companyAdmin("managePeople");

function findPerson(id: Id): Result<Admin & { person: Person }> {
  const can = admin();
  if (!can.ok) return can;
  const person = peopleOf(getData(), can.company.id).find((item) => item.id === id);
  return person ? { ...can, person } : refuse("That person is no longer in this directory.", "No longer available");
}

function tidy(details: PersonDetails, person: Person | null): PersonDetails {
  return {
    firstName: details.firstName.trim(),
    lastName: details.lastName.trim(),
    email: details.email.trim(),
    employeeId: details.employeeId.trim(),
    department: details.department,
    team: details.team,
    roles: rolesFrom(details.roles, person),
  };
}

export function addPerson(input: PersonDetails): Result {
  const can = admin();
  if (!can.ok) return can;
  const details = tidy(input, null);
  const good = checkPerson(getData().people, can.viewer.person.id, null, details);
  if (!good.ok) return good;
  changeAndRecord(can, can.company.id, `Invited ${details.firstName} ${details.lastName}`, (data) =>
    invitePerson(data, getNow(), can.company.id, details),
  );
  return good;
}

export function editPerson(id: Id, input: PersonDetails): Result {
  const found = findPerson(id);
  if (!found.ok) return found;
  const { person, viewer, company } = found;
  const details = tidy(input, person);
  const good = checkPerson(getData().people, viewer.person.id, person, details);
  if (!good.ok) return good;
  const sameRoles = [...person.roles].sort().join() === [...details.roles].sort().join();
  const roles = sameRoles ? person.roles : details.roles;
  changeAndRecord(
    found,
    company.id,
    `${sameRoles ? "Edited" : "Changed roles for"} ${details.firstName} ${details.lastName}`,
    (data) => changePerson(data, id, { ...details, roles }),
  );
  return good;
}

/** Deactivates, or lets back in. Every session of theirs ends at once. */
export function switchAccess(id: Id): Result<{ message: string }> {
  const found = findPerson(id);
  if (!found.ok) return found;
  const { person, viewer, company } = found;
  const good = checkDeactivation(viewer.person.id, id);
  if (!good.ok) return good;
  const reactivates = person.status === "Deactivated";
  changeAndRecord(
    found,
    company.id,
    `${reactivates ? "Reactivated" : "Deactivated"} ${person.firstName} ${person.lastName}`,
    (data) => switchDeactivated(data, person),
  );
  return { ok: true, message: `${person.firstName} can ${reactivates ? "sign in again" : "no longer sign in"}` };
}

export function resendInvitation(id: Id): Result {
  const found = findPerson(id);
  if (!found.ok) return found;
  const { person, company } = found;
  if (person.status !== "Invited") return refuse(`${person.firstName} has already accepted.`, "Invitation not sent");
  changeAndRecord(found, company.id, `Resent the invitation to ${person.firstName} ${person.lastName}`, (data) =>
    sendInvitation(data, getNow(), person),
  );
  return found;
}

export function checkRows(text: string): Result<{ rows: ImportRow[] }> {
  const can = admin();
  return can.ok ? checkPeopleCsv(text, getData().people, can.company.id) : can;
}

/** Checks the size first, so a huge file is never read. */
export async function readPeopleFile(file: File): Promise<Result<{ text: string }>> {
  if (file.size > MOST_CSV_BYTES) return refuse("That file is over 1 MB. Choose a smaller one.", "File not checked");
  try {
    return { ok: true, text: await file.text() };
  } catch {
    return refuse("This browser couldn’t read the file. Try again.", "File not checked");
  }
}

/** Checks every row again, because the directory may have changed since. */
export function importRows(text: string): Result<{ message: string }> {
  const checked = checkRows(text);
  if (!checked.ok) return checked;
  const can = admin();
  if (!can.ok) return can;
  const imported = checked.rows.filter((row) => !row.problem).length;
  const skipped = checked.rows.length - imported;
  if (!imported) return refuse("None of these rows can be imported. Fix the problems and check again.", "Nothing imported");
  const noun = imported === 1 ? "employee" : "employees";
  changeAndRecord(can, can.company.id, `Imported ${imported} ${noun}, skipped ${skipped}`, (data) =>
    importPeople(data, getNow(), can.company.id, checked.rows),
  );
  const rest = ` The first ${INVITED_AT_ONCE} invitations are in the demo inbox. Use Resend for the rest.`;
  return {
    ok: true,
    message: `${imported} imported, ${skipped} skipped${imported > INVITED_AT_ONCE ? `.${rest}` : ""}`,
  };
}

export function exportPeople(): Result<{ fileName: string; content: string }> {
  const can = admin();
  if (!can.ok) return can;
  const content = toCsv(peopleTable(peopleOf(getData(), can.company.id)));
  changeAndRecord(can, can.company.id, "Exported the people list");
  return { ok: true, fileName: "workwell-people.csv", content };
}
