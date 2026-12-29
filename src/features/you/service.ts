import shiftPresets from "@/data/seed/shift-presets.json";
import { updateData } from "@/data/stores/dataStore";
import { changeOwnDetails, changeProfile, checkOwnDetails, type OwnDetails } from "@/domain/profiles";
import { refuse, type Result } from "@/domain/result";
import { isClockTime } from "@/domain/time";
import type { ClockTime, EmployeeProfile, NotificationPreferences, ShiftPreset, TimeZoneName } from "@/domain/types";
import { ownProfile } from "../ownProfile";

function change(apply: (profile: EmployeeProfile) => EmployeeProfile): Result {
  const own = ownProfile("changeOwnWellness");
  if (own.ok) updateData((data) => changeProfile(data, own.profileId, apply));
  return own;
}

export function saveOwnDetails(typed: OwnDetails): Result {
  const own = ownProfile("changeOwnWellness");
  if (!own.ok) return own;
  const details = {
    ...typed,
    firstName: typed.firstName.trim(),
    lastName: typed.lastName.trim(),
    name: typed.name.trim(),
  };
  const good = checkOwnDetails(details);
  if (good.ok) updateData((data) => changeOwnDetails(data, own.viewer.person.id, own.profileId, details));
  return good;
}

export interface DayTimes {
  start: ClockTime;
  end: ClockTime;
  sleepFrom: ClockTime;
  sleepUntil: ClockTime;
  dayStart: ClockTime;
}
export const presetNames = Object.keys(shiftPresets) as ShiftPreset[];
export const presetTimes = (preset: ShiftPreset): DayTimes => shiftPresets[preset];

const withTimes = (
  profile: EmployeeProfile,
  { start, end, sleepFrom, sleepUntil, dayStart }: DayTimes,
): EmployeeProfile => ({
  ...profile,
  shift: { ...profile.shift, start, end },
  sleep: { from: sleepFrom, until: sleepUntil },
  dayStart,
});

export const setShiftEnabled = (enabled: boolean): Result =>
  change((profile) => ({ ...profile, shift: { ...profile.shift, enabled } }));

export const choosePreset = (preset: ShiftPreset): Result =>
  change((profile) => {
    const next = withTimes(profile, presetTimes(preset));
    return { ...next, shift: { ...next.shift, preset } };
  });

/** Applies to new entries. Past ones keep the wellness day they were logged on. */
export function saveDay(times: DayTimes, timeZone: TimeZoneName): Result {
  const own = ownProfile("changeOwnWellness");
  if (!own.ok) return own;
  const empty = Object.entries(times).find(([, time]: [string, string]) => !isClockTime(time));
  if (empty) return refuse("Enter a time", undefined, empty[0]);
  return change((profile) => ({ ...withTimes(profile, times), timeZone }));
}

export const setPreference = (key: keyof NotificationPreferences, on: boolean): Result =>
  change((profile) => ({ ...profile, preferences: { ...profile.preferences, [key]: on } }));

/** The same time twice means no quiet hours. */
export function setQuietHours(quietHours: EmployeeProfile["quietHours"]): Result {
  const own = ownProfile("changeOwnWellness");
  if (!own.ok) return own;
  if (!isClockTime(quietHours.from)) return refuse("Enter a time", undefined, "from");
  if (!isClockTime(quietHours.until)) return refuse("Enter a time", undefined, "until");
  return change((profile) => ({ ...profile, quietHours }));
}

export const setWidget = (key: keyof EmployeeProfile["widgets"], on: boolean): Result =>
  change((profile) => ({ ...profile, widgets: { ...profile.widgets, [key]: on } }));
