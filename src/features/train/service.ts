import { protectStorage } from "@/data/storageCare";
import { getNow } from "@/data/stores/clockStore";
import { getData, updateData } from "@/data/stores/dataStore";
import { newId } from "@/domain/id";
import { changeProfile } from "@/domain/profiles";
import { refuse, type Result } from "@/domain/result";
import { logTimes } from "@/domain/time";
import type { EmployeeProfile, Id, WorkoutEntry } from "@/domain/types";
import { checkDuplicate, checkWorkout, EARLIER_DAYS, NOTES_LIMIT, type WorkoutNumbers } from "@/domain/workouts";
import { ownProfile } from "../ownProfile";

export type WorkoutDetails = WorkoutNumbers & Pick<WorkoutEntry, "notes">;

const clean = ({ sets, reps, weightKg, minutes, distanceKm, notes }: WorkoutDetails): WorkoutDetails => ({
  sets,
  reps,
  weightKg,
  minutes,
  distanceKm,
  notes: notes.trim().slice(0, NOTES_LIMIT),
});
const gone = () => refuse("That entry is no longer in your history.", "Workout not saved");

export function logWorkout(exerciseId: Id, details: WorkoutDetails, daysBack = 0): Result<{ entry: WorkoutEntry }> {
  const own = ownProfile("logFoodAndWorkouts");
  if (!own.ok) return own;
  if (!getData().exercises.some((exercise) => exercise.id === exerciseId))
    return refuse("That exercise is no longer available.", "Workout not saved");
  if (!Number.isInteger(daysBack) || daysBack < 0 || daysBack > EARLIER_DAYS)
    return refuse("Choose this wellness day or one of the 13 before it", "Workout not saved", "daysBack");
  const good = checkWorkout(details);
  if (!good.ok) return good;
  const now = getNow();
  const entry: WorkoutEntry = { id: newId(), exerciseId, ...clean(details), ...logTimes(now, own.profile, daysBack) };
  const fresh = checkDuplicate(entry, own.profile.workoutLog, logTimes(now, own.profile).wellnessDay);
  if (!fresh.ok) return fresh;
  void protectStorage();
  change(own.profileId, (profile) => ({ ...profile, workoutLog: [...profile.workoutLog, entry] }));
  return { ok: true, entry };
}

/** Changes the numbers and notes. The exercise, time and wellness day stay. */
export function editWorkout(id: Id, details: WorkoutDetails): Result {
  const own = ownProfile("logFoodAndWorkouts");
  if (!own.ok) return own;
  if (!own.profile.workoutLog.some((entry) => entry.id === id)) return gone();
  const good = checkWorkout(details);
  if (!good.ok) return good;
  change(own.profileId, (profile) => ({
    ...profile,
    workoutLog: profile.workoutLog.map((entry) => (entry.id === id ? { ...entry, ...clean(details) } : entry)),
  }));
  return { ok: true };
}

export function deleteWorkout(id: Id): Result {
  const own = ownProfile("logFoodAndWorkouts");
  if (own.ok)
    change(own.profileId, (profile) => ({
      ...profile,
      workoutLog: profile.workoutLog.filter((entry) => entry.id !== id),
    }));
  return own;
}

export function startProgram(programId: Id): Result {
  const own = ownProfile("logFoodAndWorkouts");
  if (!own.ok) return own;
  if (!getData().programs.some((program) => program.id === programId && program.published))
    return refuse("That program is no longer available.", "Program not started");
  change(own.profileId, (profile) => ({ ...profile, programId, programPaused: false }));
  return { ok: true };
}

export function pauseProgram(programPaused: boolean): Result {
  const own = ownProfile("logFoodAndWorkouts");
  if (own.ok) change(own.profileId, (profile) => ({ ...profile, programPaused }));
  return own;
}

function change(profileId: Id, apply: (profile: EmployeeProfile) => EmployeeProfile): void {
  updateData((data) => changeProfile(data, profileId, apply));
}
