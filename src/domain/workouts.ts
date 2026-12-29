import { refuse, type Result } from "./result";
import { daysBetween } from "./time";
import type { WellnessDay, WorkoutEntry } from "./types";

export type WorkoutNumbers = Pick<WorkoutEntry, "sets" | "reps" | "weightKg" | "minutes" | "distanceKm">;
const TITLE = "Workout not saved";
const limits: readonly [keyof WorkoutNumbers, number, string][] = [
  ["sets", 50, "Enter 50 sets or fewer"],
  ["reps", 500, "Enter 500 reps or fewer"],
  ["weightKg", 500, "Enter 500 kg or less"],
  ["minutes", 600, "Enter 600 minutes or fewer"],
  ["distanceKm", 200, "Enter 200 km or less"],
];

export function checkWorkout(numbers: WorkoutNumbers): Result {
  const { sets, reps, minutes, distanceKm } = numbers;
  const usable = limits.every(([key]) => numbers[key] >= 0);
  if (!usable || !((sets && reps) || minutes || distanceKm))
    return refuse("Enter sets and reps, minutes or distance", TITLE, "sets");
  const over = limits.find(([key, most]) => numbers[key] > most);
  return over ? refuse(over[2], TITLE, over[0]) : { ok: true };
}

type NewWorkout = Pick<WorkoutEntry, "exerciseId" | "loggedAt" | "wellnessDay"> & WorkoutNumbers;

/** `today` is the current wellness day: entries for an earlier day are compared whatever their time. */
export function checkDuplicate(entry: NewWorkout, log: readonly WorkoutEntry[], today: WellnessDay): Result {
  const repeated = log.some(
    (other) =>
      other.exerciseId === entry.exerciseId &&
      other.wellnessDay === entry.wellnessDay &&
      limits.every(([key]) => other[key] === entry[key]) &&
      (entry.wellnessDay !== today || other.loggedAt.slice(0, 16) === entry.loggedAt.slice(0, 16)),
  );
  return repeated ? refuse("You’ve already logged this. Edit it in your history instead.", TITLE) : { ok: true };
}

/** "3 × 10, 8 kg" */
export const describeWorkout = ({ sets, reps, weightKg, minutes, distanceKm }: WorkoutNumbers): string =>
  [
    sets && reps ? `${sets} × ${reps}` : "",
    weightKg ? `${weightKg} kg` : "",
    minutes ? `${minutes} min` : "",
    distanceKm ? `${distanceKm} km` : "",
  ]
    .filter(Boolean)
    .join(", ");

/** "Sessions in the last seven days": wellness days with a workout, today included. */
export const sessionsInLastWeek = (log: readonly WorkoutEntry[], today: WellnessDay): number =>
  new Set(
    log
      .map((entry) => entry.wellnessDay)
      .filter((day) => {
        const ago = daysBetween(day, today);
        return ago >= 0 && ago < 7;
      }),
  ).size;
