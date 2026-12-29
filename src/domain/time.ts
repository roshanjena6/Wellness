import type { ClockTime, IsoInstant, TimeZoneName, WellnessDay } from "./types";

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
