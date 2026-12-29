import { challengeState, countedDays, isOpenTo } from "./challenges";
import { foodOn, totalOf } from "./nutrition";
import { addDays, daysBetween } from "./time";
import type { AppData, Badge, EmployeeProfile, FoodEntry, Id, Program, WellnessDay, WorkoutEntry } from "./types";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/** The last wellness days up to today, oldest first. */
export const lastDays = (today: WellnessDay, count: number): WellnessDay[] =>
  Array.from({ length: count }, (_, index) => addDays(today, index - count + 1));

/** "Day in December", or "Day in December and January" when the days cross into a new month. */
export function dayAxisName(days: readonly WellnessDay[]): string {
  const months = [...new Set(days.map((day) => MONTHS[Number(day.slice(5, 7)) - 1] ?? ""))];
  return `Day in ${months.join(" and ")}`;
}

/** Calories for each day. A day with nothing logged is null, never zero. */
export const caloriesByDay = (log: readonly FoodEntry[], days: readonly WellnessDay[]): (number | null)[] =>
  days.map((day) => {
    const entries = foodOn(log, day);
    return entries.length ? totalOf(entries).calories : null;
  });

export const exercisesByDay = (log: readonly WorkoutEntry[], days: readonly WellnessDay[]): number[] =>
  days.map((day) => log.filter((entry) => entry.wellnessDay === day).length);

/** A running total. A workout without sets, such as a walk, counts as one. */
export function setsSoFar(log: readonly WorkoutEntry[], days: readonly WellnessDay[]): number[] {
  let total = 0;
  return days.map((day) => {
    for (const entry of log) if (entry.wellnessDay === day) total += entry.sets || 1;
    return total;
  });
}

export interface Completion {
  id: Id;
  title: string;
  done: number;
  /** The goal, or every day of the challenge. */
  outOf: number;
  isGoal: boolean;
}
/** The running challenges they joined. */
export const challengeCompletion = (
  data: Pick<AppData, "challenges">,
  profile: EmployeeProfile,
  companyId: Id,
  today: WellnessDay,
): Completion[] =>
  data.challenges
    .filter(
      (challenge) =>
        isOpenTo(challenge, companyId) &&
        profile.joinedChallengeIds.includes(challenge.id) &&
        challengeState(challenge, today) === "running",
    )
    .map((challenge) => {
      const isGoal = challenge.type === "goal" && challenge.goalDays !== null;
      const outOf = isGoal ? (challenge.goalDays ?? 1) : daysBetween(challenge.startDay, challenge.endDay) + 1;
      return { id: challenge.id, title: challenge.title, done: Math.min(outOf, countedDays(profile, challenge)), outOf, isGoal };
    });

/** The badge earned last. When several were earned at once, the last in the list. */
export function latestBadge(badges: readonly Badge[], earned: EmployeeProfile["badges"]): Badge | null {
  let latest: Badge | null = null;
  let latestAt = -Infinity;
  for (const badge of badges) {
    const at = Date.parse(earned[badge.id] ?? "");
    if (at >= latestAt) {
      latest = badge;
      latestAt = at;
    }
  }
  return latest;
}

export const suggestedPrograms = (programs: readonly Program[], ownId: Id | null): Program[] =>
  programs.filter((program) => program.published && program.id !== ownId).slice(0, 3);
