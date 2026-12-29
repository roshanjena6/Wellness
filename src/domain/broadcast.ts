import { newId } from "./id";
import { notifyProfile, type Message } from "./notifications";
import { activeEmployees, ensureProfile } from "./profiles";
import type { AppData, Id, IsoInstant } from "./types";

/**
 * Tells every active employee of a company, or of all of them. Someone who hasn't used the Employee role yet
 * gets their profile now, because that is where an employee's messages are kept.
 */
export function notifyEmployees(data: AppData, scope: Id | "all", now: IsoInstant, message: Message): AppData {
  return activeEmployees(data, scope).reduce((next, person) => {
    const company = next.companies.find((item) => item.id === person.companyId);
    if (!company) return next;
    const ready = ensureProfile(next, person, company, newId());
    return notifyProfile(ready.data, ready.profileId, now, message);
  }, data);
}

export function sendAnnouncement(
  data: AppData,
  scope: Id | "all",
  now: IsoInstant,
  { title, body }: { title: string; body: string },
): { data: AppData; recipients: number } {
  const recipients = activeEmployees(data, scope).length;
  const sent = notifyEmployees(data, scope, now, { category: "news", title, body, linkTo: null });
  return {
    recipients,
    data: { ...sent, announcements: [{ id: newId(), title, body, sentAt: now, scope, recipients }, ...sent.announcements] },
  };
}
