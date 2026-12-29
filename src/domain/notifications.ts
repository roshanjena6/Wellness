import { challengeState } from "./challenges";
import { newId } from "./id";
import type { Viewer } from "./permissions";
import { changeProfile, profileIdFor } from "./profiles";
import { formatClock, formatDay, daysBetween, isWithin, logTimes, minutesOf, nextTimeAt, toLocalTime } from "./time";
import type { AppData, AppNotification, DemoEmail, EmployeeProfile, Id, IsoInstant } from "./types";

const KEPT = 40;
export type Message = Pick<AppNotification, "category" | "title" | "body" | "linkTo">;

/** When the current quiet hours end, or null outside them. The same start and end means no quiet hours. */
export function quietUntil(
  now: IsoInstant,
  { quietHours, timeZone }: Pick<EmployeeProfile, "quietHours" | "timeZone">,
): IsoInstant | null {
  const { from, until } = quietHours;
  const { minuteOfDay } = toLocalTime(now, timeZone);
  if (from === until || !isWithin(minuteOfDay, minutesOf(from), minutesOf(until))) return null;
  return nextTimeAt(until, now, timeZone);
}

/** Whose list to show: the employee profile in the Employee role, the person's own in every other role. */
export function inboxKeyFor(data: Pick<AppData, "companies">, { person, role, companyId }: Viewer): Id {
  const company = data.companies.find((item) => item.id === companyId) ?? null;
  return (role === "employee" && profileIdFor(person, company)) || person.id;
}

const append = (data: AppData, key: Id, message: Message, now: IsoInstant, deliverAt: IsoInstant | null): AppData => ({
  ...data,
  notifications: {
    ...data.notifications,
    [key]: [{ id: newId(), ...message, createdAt: now, deliverAt, read: false }, ...(data.notifications[key] ?? [])].slice(
      0,
      KEPT,
    ),
  },
});

export const sendEmail = (
  data: AppData,
  now: IsoInstant,
  email: Pick<DemoEmail, "to" | "subject" | "body"> & { action?: DemoEmail["action"] },
): AppData => ({
  ...data,
  demoInbox: [{ id: newId(), action: null, ...email, sentAt: now }, ...data.demoInbox].slice(0, KEPT),
});

/** To an employee. Respects their switches and quiet hours, except for security messages. */
export function notifyProfile(data: AppData, profileId: Id, now: IsoInstant, message: Message): AppData {
  const profile = data.profiles[profileId];
  if (!profile) return data;
  const { category } = message;
  const isSecurity = category === "security";
  if (!isSecurity && !profile.preferences[category]) return data;
  const next = append(data, profileId, message, now, isSecurity ? null : quietUntil(now, profile));
  const owner = data.people.find((person) => person.profileId === profileId);
  return owner && (isSecurity || profile.preferences.email)
    ? sendEmail(next, now, { to: owner.email, subject: message.title, body: message.body })
    : next;
}

/** To someone without an employee profile. They have no switches or quiet hours. */
export function notifyPerson(data: AppData, personId: Id, now: IsoInstant, message: Message): AppData {
  const person = data.people.find((item) => item.id === personId);
  if (!person) return data;
  const next = append(data, personId, message, now, null);
  return message.category === "security"
    ? sendEmail(next, now, { to: person.email, subject: message.title, body: message.body })
    : next;
}

/** A security message about someone's own account. It goes to the list they are using, and always by email. */
export function notifyAccount(data: AppData, personId: Id, key: Id, now: IsoInstant, message: Message): AppData {
  const person = data.people.find((item) => item.id === personId);
  if (!person) return data;
  return sendEmail(append(data, key, message, now, null), now, {
    to: person.email,
    subject: message.title,
    body: message.body,
  });
}

const isDelivered = (item: AppNotification, now: IsoInstant) =>
  item.deliverAt === null || Date.parse(item.deliverAt) <= Date.parse(now);

export const deliveredTo = (data: AppData, key: Id, now: IsoInstant): AppNotification[] =>
  (data.notifications[key] ?? []).filter((item) => isDelivered(item, now));
export const heldCount = (data: AppData, key: Id, now: IsoInstant): number =>
  (data.notifications[key] ?? []).filter((item) => !isDelivered(item, now)).length;
export const unreadCount = (data: AppData, key: Id, now: IsoInstant): number =>
  deliveredTo(data, key, now).filter((item) => !item.read).length;

/** Marks one as read, or all of them. Those still held for quiet hours stay unread. */
export function markRead(data: AppData, key: Id, now: IsoInstant, id?: Id): AppData {
  const list = data.notifications[key] ?? [];
  const isDue = (item: AppNotification) => !item.read && isDelivered(item, now) && (id === undefined || item.id === id);
  if (!list.some(isDue)) return data;
  return {
    ...data,
    notifications: { ...data.notifications, [key]: list.map((item) => (isDue(item) ? { ...item, read: true } : item)) },
  };
}

/** Adds the reminders that are due. Returns the same data when there are none. */
export function sendReminders(data: AppData, profileId: Id, now: IsoInstant): AppData {
  const profile = data.profiles[profileId];
  if (!profile) return data;
  let next = data;
  const today = logTimes(now, profile).wellnessDay;
  const { shift, preferences, remindersSent } = profile;
  const program = data.programs.find((item) => item.id === profile.programId);
  const untilShift = (minutesOf(shift.start) - toLocalTime(now, profile.timeZone).minuteOfDay + 1440) % 1440;
  if (
    shift.enabled &&
    program &&
    !profile.programPaused &&
    preferences.workout &&
    remindersSent.workoutDay !== today &&
    untilShift >= 20 &&
    untilShift <= 180 &&
    !profile.workoutLog.some((entry) => entry.wellnessDay === today)
  ) {
    next = changeProfile(next, profileId, (current) => ({
      ...current,
      remindersSent: { ...current.remindersSent, workoutDay: today },
    }));
    next = notifyProfile(next, profileId, now, {
      category: "workout",
      title: "Time for a session before your shift?",
      body: `${program.title} fits before you clock on at ${formatClock(shift.start)}.`,
      linkTo: "/train/program",
    });
  }
  for (const challenge of data.challenges) {
    if (
      !challenge.published ||
      !profile.joinedChallengeIds.includes(challenge.id) ||
      remindersSent.challengeIds.includes(challenge.id) ||
      challengeState(challenge, today) !== "running" ||
      daysBetween(today, challenge.endDay) > 1
    )
      continue;
    next = changeProfile(next, profileId, (current) => ({
      ...current,
      remindersSent: {
        ...current.remindersSent,
        challengeIds: [...current.remindersSent.challengeIds, challenge.id],
      },
    }));
    next = notifyProfile(next, profileId, now, {
      category: "challenge",
      title: `${challenge.title} ends soon`,
      body: `It finishes on ${formatDay(challenge.endDay)}.`,
      linkTo: "/challenges",
    });
  }
  return next;
}
