import type { SkyDay } from "@/components/sky/geometry";
import { useClockStore } from "@/data/stores/clockStore";
import { useDataStore } from "@/data/stores/dataStore";
import { useSessionStore } from "@/data/stores/sessionStore";
import { unreadCount } from "@/domain/notifications";
import { companiesFor } from "@/domain/permissions";
import { profileIdFor } from "@/domain/profiles";
import {
  formatClock,
  formatMinutes,
  HOUR,
  minutesOf,
  toLocalTime,
  wellnessDayOf,
  zoneFor,
  type LocalTime,
} from "@/domain/time";
import type { Company, EmployeeProfile, IsoInstant, Role, TimeZoneName, WellnessDay } from "@/domain/types";

export interface Shell {
  role: Role;
  roles: readonly Role[];
  company: Company;
  companies: readonly Company[];
  /** Whose initials show on the account button. */
  personName: string;
  unread: number;
  realTime: boolean;
  zone: TimeZoneName;
  local: LocalTime;
  /** The signed-in employee's own profile. Null in every other role. */
  profile: EmployeeProfile | null;
  wellnessDay: WellnessDay | null;
}

/** Everything the frame around the pages needs to know. */
export function useShell(): Shell {
  const data = useDataStore((state) => state.data);
  const session = useSessionStore((state) => state.session);
  const clock = useClockStore();
  const person = data.people.find((item) => item.id === session?.personId) ?? null;
  const role = session?.role ?? "employee";
  const company = data.companies.find((item) => item.id === session?.companyId) ?? data.companies[0];
  if (!company) throw new Error("There are no companies");
  const profileId = person && role === "employee" ? profileIdFor(person, company) : null;
  const profile = profileId ? (data.profiles[profileId] ?? null) : null;
  const zone = zoneFor(role, company, profile);
  const local = toLocalTime(clock.now, zone);
  return {
    role,
    roles: person?.roles ?? [],
    company,
    companies: person ? companiesFor(person, role, data.companies) : [],
    personName: person ? `${person.firstName} ${person.lastName}` : "",
    unread: person ? unreadCount(data, profileId ?? person.id, clock.now) : 0,
    realTime: clock.useRealTime,
    zone,
    local,
    profile,
    wellnessDay: profile && wellnessDayOf(local, profile.dayStart),
  };
}

export function skyFor({ local, profile, wellnessDay }: Shell): { hours: number; day: SkyDay | null; description: string } {
  const hours = local.epoch / HOUR;
  const now = formatMinutes(local.minuteOfDay);
  if (!profile) return { hours, day: null, description: `The sky at ${now}` };
  const { shift, sleep, dayStart, timeZone } = profile;
  const range = `${formatClock(shift.start)} to ${formatClock(shift.end)}`;
  const minutesLogged = (entries: readonly { loggedAt: IsoInstant; wellnessDay: WellnessDay }[]) =>
    entries
      .filter((entry) => entry.wellnessDay === wellnessDay)
      .map((entry) => toLocalTime(entry.loggedAt, timeZone).minuteOfDay);
  return {
    hours,
    day: {
      dayStart: minutesOf(dayStart),
      shift: shift.enabled
        ? { start: minutesOf(shift.start), end: minutesOf(shift.end), label: `Shift, ${range}` }
        : null,
      sleep: { from: minutesOf(sleep.from), until: minutesOf(sleep.until) },
      foods: minutesLogged(profile.foodLog),
      workouts: minutesLogged(profile.workoutLog),
    },
    description: `Your day from ${formatClock(dayStart)}. ${shift.enabled ? `Shift ${range}. ` : ""}Sleep ${formatClock(
      sleep.from,
    )} to ${formatClock(sleep.until)}. It is now ${now}.`,
  };
}
