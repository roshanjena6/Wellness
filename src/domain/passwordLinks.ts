import { findByEmail } from "./accounts";
import { notifyAccount, sendEmail } from "./notifications";
import { ensureProfile } from "./profiles";
import type { AppData, DemoEmail, Id, IsoInstant, Person } from "./types";

const changePerson = (data: AppData, id: Id, change: Partial<Person>): AppData => ({
  ...data,
  people: data.people.map((person) => (person.id === id ? { ...person, ...change } : person)),
});

/** Sends nothing when the email has no account, or a deactivated one. The answer on screen is always the same. */
export function sendResetLink(data: AppData, now: IsoInstant, email: string): AppData {
  const person = findByEmail(data.people, email);
  if (!person || person.status === "Deactivated") return data;
  return sendEmail(data, now, {
    to: person.email,
    subject: "Reset your WorkWell password",
    body: "Choose a new password using the button. If you didn’t ask for this, ignore it.",
    action: { kind: "set-password", personId: person.id, label: "Reset password", used: false },
  });
}

export interface PasswordLink {
  email: DemoEmail;
  person: Person;
}

/** The invitation or reset email behind a link. Null once it has been used, or when it was never sent. */
export function findPasswordLink(data: Pick<AppData, "demoInbox" | "people">, emailId: Id): PasswordLink | null {
  const email = data.demoInbox.find((item) => item.id === emailId);
  const person = data.people.find((item) => item.id === email?.action?.personId);
  return email?.action && !email.action.used && person ? { email, person } : null;
}

/** Saves a password that has been checked and hashed, and signs out every older session. */
export function changePassword(
  data: AppData,
  personId: Id,
  passwordHash: string,
  now: IsoInstant,
  notificationKey: Id,
): AppData {
  const person = data.people.find((item) => item.id === personId);
  if (!person) return data;
  return notifyAccount(
    changePerson(data, personId, { passwordHash, sessionVersion: person.sessionVersion + 1 }),
    personId,
    notificationKey,
    now,
    {
      category: "security",
      title: "Password changed",
      body: "If this wasn’t you, contact your company admin.",
      linkTo: null,
    },
  );
}

/** Uses up the link, accepts the invitation if there was one, and saves the password. */
export function acceptPasswordLink(
  data: AppData,
  { email, person }: PasswordLink,
  passwordHash: string,
  now: IsoInstant,
  newProfileId: Id,
): AppData {
  const used: AppData = {
    ...changePerson(data, person.id, { status: "Active" }),
    demoInbox: data.demoInbox.map((item) =>
      item.id === email.id && item.action ? { ...item, action: { ...item.action, used: true } } : item,
    ),
  };
  const company = data.companies.find((item) => item.id === person.companyId);
  // The message goes to the notifications they see first after signing in.
  if (company && person.roles[0] === "employee") {
    const ready = ensureProfile(used, person, company, newProfileId);
    return changePassword(ready.data, person.id, passwordHash, now, ready.profileId);
  }
  return changePassword(used, person.id, passwordHash, now, person.id);
}

export const setEmailCodes = (data: AppData, personId: Id, mfaEnabled: boolean): AppData =>
  changePerson(data, personId, { mfaEnabled });

/** Signs the person out on every device. */
export function endEverySession(data: AppData, personId: Id): AppData {
  const person = data.people.find((item) => item.id === personId);
  return person ? changePerson(data, personId, { sessionVersion: person.sessionVersion + 1 }) : data;
}
