import type { ClockTime, Company, EmployeeProfile, IsoInstant, Role, TimeZoneName, WellnessDay } from "./types";

const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

const formatters = new Map<TimeZoneName, Intl.DateTimeFormat>();
function formatterFor(zone: TimeZoneName): Intl.DateTimeFormat {
  let formatter = formatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-AU", {
      timeZone: `Australia/${zone}`,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    });
    formatters.set(zone, formatter);
  }
  return formatter;
}

/** A local wall-clock reading. `epoch` is that reading in ms as if it were UTC: use it only to compare and format. */
export interface LocalTime {
  epoch: number;
  minuteOfDay: number;
}

export function toLocalTime(instant: IsoInstant, zone: TimeZoneName): LocalTime {
  const parts: Record<string, number> = {};
  for (const part of formatterFor(zone).formatToParts(new Date(instant))) parts[part.type] = Number(part.value);
  const { year = 0, month = 1, day = 1, hour = 0, minute = 0 } = parts;
  return { epoch: Date.UTC(year, month - 1, day, hour, minute), minuteOfDay: hour * 60 + minute };
}

export function minutesOf(clock: ClockTime): number {
  const [hours = 0, minutes = 0] = clock.split(":").map(Number);
  return hours * 60 + minutes;
}

export const isClockTime = (value: string): value is ClockTime => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

/** "1:20 am" */
export function formatMinutes(minuteOfDay: number): string {
  const total = ((Math.round(minuteOfDay) % 1440) + 1440) % 1440;
  const hours = Math.floor(total / 60);
  return `${hours % 12 || 12}:${String(total % 60).padStart(2, "0")} ${hours < 12 ? "am" : "pm"}`;
}

export const formatClock = (clock: ClockTime): string => formatMinutes(minutesOf(clock));

/** "Tuesday 29 Dec", or "Tue 29 Dec" when short. */
export function formatDate(local: LocalTime, short = false): string {
  const date = new Date(local.epoch);
  const name = DAY_NAMES[date.getUTCDay()] ?? "";
  return `${short ? name.slice(0, 3) : name} ${date.getUTCDate()} ${MONTH_NAMES[date.getUTCMonth()] ?? ""}`;
}

/** The local date after taking away the day start time. */
export function wellnessDayOf(local: LocalTime, dayStart: ClockTime): WellnessDay {
  return new Date(local.epoch - minutesOf(dayStart) * MINUTE).toISOString().slice(0, 10);
}

export function weekdayOf(day: WellnessDay): string {
  return DAY_NAMES[new Date(`${day}T00:00:00Z`).getUTCDay()] ?? "";
}

export const addHours = (instant: IsoInstant, hours: number): IsoInstant =>
  new Date(Date.parse(instant) + hours * HOUR).toISOString();

/** True from the first minute up to, but not including, the last. Can pass midnight. The same time twice is a full day. */
export const isWithin = (minuteOfDay: number, from: number, until: number): boolean =>
  from < until ? minuteOfDay >= from && minuteOfDay < until : minuteOfDay >= from || minuteOfDay < until;

/** The UTC instant at which clocks in the zone show this reading. Right on both sides of daylight saving. */
export function toInstant(epoch: number, zone: TimeZoneName): IsoInstant {
  const offsetAt = (time: number) =>
    toLocalTime(new Date(time).toISOString(), zone).epoch - Math.floor(time / MINUTE) * MINUTE;
  const guess = epoch - offsetAt(epoch);
  return new Date(epoch - offsetAt(guess)).toISOString();
}

/** The same time of day, some days earlier. */
export const daysBefore = (instant: IsoInstant, days: number, zone: TimeZoneName): IsoInstant =>
  days === 0 ? instant : toInstant(toLocalTime(instant, zone).epoch - days * DAY, zone);

/** The next instant at which clocks in the zone show this time. */
export function nextTimeAt(clock: ClockTime, now: IsoInstant, zone: TimeZoneName): IsoInstant {
  const local = toLocalTime(now, zone);
  const today = local.epoch - local.minuteOfDay * MINUTE + minutesOf(clock) * MINUTE;
  return toInstant(today > local.epoch ? today : today + DAY, zone);
}

/** The calendar date in a zone. */
export const dayIn = (now: IsoInstant, zone: TimeZoneName): WellnessDay =>
  new Date(toLocalTime(now, zone).epoch).toISOString().slice(0, 10);
export const isDay = (value: string): value is WellnessDay =>
  /^\d{4}-\d\d-\d\d$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

const dayNumber = (day: WellnessDay): number => Date.parse(`${day}T00:00:00Z`) / DAY;

export const addDays = (day: WellnessDay, days: number): WellnessDay =>
  new Date((dayNumber(day) + days) * DAY).toISOString().slice(0, 10);

/** Whole days from one to the other. Negative when `to` is earlier. */
export const daysBetween = (from: WellnessDay, to: WellnessDay): number => dayNumber(to) - dayNumber(from);

/** "Thu 31 Dec", or "Thursday 31 Dec" when not short. */
export const formatDay = (day: WellnessDay, short = true): string =>
  formatDate({ epoch: dayNumber(day) * DAY, minuteOfDay: 0 }, short);

/** "31 Dec 2026" */
export const formatFullDay = (day: WellnessDay): string => `${formatShortDay(day)} ${day.slice(0, 4)}`;

/** "31 Dec" */
export const formatShortDay = (day: WellnessDay): string => formatDay(day).replace(/^\w+ /, "");

/** Which clock a role reads: the employee's own, the company's, or Brisbane. */
export function zoneFor(
  role: Role,
  company: Pick<Company, "timeZone"> | null,
  profile: Pick<EmployeeProfile, "timeZone"> | null,
): TimeZoneName {
  if (role === "employee" && profile) return profile.timeZone;
  return (role === "company" && company?.timeZone) || "Brisbane";
}

/** Logging now, or for an earlier wellness day: the entry keeps its time of day and stores the chosen day. */
export function logTimes(
  now: IsoInstant,
  profile: Pick<EmployeeProfile, "timeZone" | "dayStart">,
  daysBack = 0,
): { loggedAt: IsoInstant; wellnessDay: WellnessDay } {
  const today = wellnessDayOf(toLocalTime(now, profile.timeZone), profile.dayStart);
  return { loggedAt: daysBefore(now, daysBack, profile.timeZone), wellnessDay: addDays(today, -daysBack) };
}
