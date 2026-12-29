import { findByEmail, isEmail } from "./accounts";
import type { CsvValue } from "./csv";
import { changeCompany } from "./groups";
import { newId } from "./id";
import { sendEmail } from "./notifications";
import type { ImportRow } from "./peopleImport";
import { checkRoles, grantableRoles } from "./permissions";
import { refuse, type Result } from "./result";
import type { AppData, Id, IsoInstant, Person, Role } from "./types";

export type PersonDetails = Pick<
  Person,
  "firstName" | "lastName" | "email" | "employeeId" | "department" | "team" | "roles"
>;

/** Checks a new person, or changes to `person`. Emails are unique across every company. */
export function checkPerson(
  people: readonly Person[],
  actorId: Id,
  person: Person | null,
  details: PersonDetails,
): Result {
  const { firstName, lastName, email, roles } = details;
  if (!firstName || !lastName)
    return refuse("Enter a first and last name", undefined, firstName ? "lastName" : "firstName");
  if (!isEmail(email)) return refuse("Enter a valid work email", undefined, "email");
  const allowed = checkRoles(actorId, person, roles);
  if (!allowed.ok) return allowed;
  const others = people.filter((item) => item.id !== person?.id);
  if (findByEmail(others, email)) return refuse("Someone already uses that email", undefined, "email");
  return { ok: true };
}

/** In the order they are always listed. Keeps a role that can't be given here. */
export const rolesFrom = (chosen: readonly Role[], person: Person | null): Role[] => [
  ...grantableRoles.filter((role) => chosen.includes(role)),
  ...(person?.roles.filter((role) => !grantableRoles.includes(role)) ?? []),
];

/** A new link replaces any that hasn't been used, such as one sent to a wrong address. */
export function sendInvitation(data: AppData, now: IsoInstant, person: Person): AppData {
  const replaced = {
    ...data,
    demoInbox: data.demoInbox.map((email) =>
      email.action?.personId === person.id ? { ...email, action: { ...email.action, used: true } } : email,
    ),
  };
  return sendEmail(replaced, now, {
    to: person.email,
    subject: "You’re invited to WorkWell",
    body: `Hi ${person.firstName}, your company has set up a WorkWell account for you. Choose a password to start.`,
    action: { kind: "set-password", personId: person.id, label: "Accept invitation", used: false },
  });
}

const invited = (companyId: Id, details: PersonDetails): Person => ({
  ...details,
  id: newId(),
  companyId,
  status: "Invited",
  passwordHash: null,
  mfaEnabled: false,
  sessionVersion: 1,
  isDemo: false,
  canUseAllCompanies: false,
  addedInApp: true,
  profileId: null,
});

export function invitePerson(data: AppData, now: IsoInstant, companyId: Id, details: PersonDetails): AppData {
  const person = invited(companyId, details);
  return sendInvitation({ ...data, people: [...data.people, person] }, now, person);
}

/** Only this many invitations go out with an import. The demo inbox keeps the latest 40 emails. */
export const INVITED_AT_ONCE = 20;

/** Takes the rows without a problem. New teams are added to the company. */
export function importPeople(data: AppData, now: IsoInstant, companyId: Id, rows: readonly ImportRow[]): AppData {
  const people = rows
    .filter((row) => !row.problem)
    .map(({ values }) => invited(companyId, { ...values, roles: ["employee"] }));
  const teams = people.map((person) => person.team).filter(Boolean);
  const added = changeCompany({ ...data, people: [...data.people, ...people] }, companyId, (company) => ({
    ...company,
    teams: [...new Set([...company.teams, ...teams])],
  }));
  return people.slice(0, INVITED_AT_ONCE).reduce((next, person) => sendInvitation(next, now, person), added);
}

export const changePerson = (data: AppData, id: Id, change: Partial<Person>): AppData => ({
  ...data,
  people: data.people.map((person) => (person.id === id ? { ...person, ...change } : person)),
});

/** Signs them out everywhere. Reactivating someone who never chose a password makes them Invited again. */
export function switchDeactivated(data: AppData, person: Person): AppData {
  const canSignIn = person.passwordHash !== null || person.isDemo;
  return changePerson(data, person.id, {
    status: person.status !== "Deactivated" ? "Deactivated" : canSignIn ? "Active" : "Invited",
    sessionVersion: person.sessionVersion + 1,
  });
}

export function searchPeople(people: readonly Person[], search: string, status: Person["status"] | ""): Person[] {
  const wanted = search.trim().toLowerCase();
  return people.filter(
    (person) =>
      (!status || person.status === status) &&
      [person.firstName, person.lastName, person.email, person.department, person.team, person.employeeId]
        .join(" ")
        .toLowerCase()
        .includes(wanted),
  );
}

export const peopleTable = (people: readonly Person[]): CsvValue[][] => [
  ["first_name", "last_name", "email", "department", "employee_id", "team", "roles", "status"],
  ...people.map((person) => [
    person.firstName,
    person.lastName,
    person.email,
    person.department,
    person.employeeId,
    person.team,
    person.roles.join(" "),
    person.status,
  ]),
];
