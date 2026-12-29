import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { startStores } from "@/data/stores";
import { getData, updateData } from "@/data/stores/dataStore";
import { closeSession, openSession } from "@/data/stores/sessionStore";
import type { Role } from "@/domain/types";
import { personIn, profileIn, withCompany } from "@/test/fixtures";
import { deleteWorkout, editWorkout, logWorkout, pauseProgram, startProgram } from "./service";

const sets = { sets: 3, reps: 10, weightKg: 0, minutes: 0, distanceKm: 0, notes: "" };
const mine = () => profileIn(getData(), "profile-a");
const signInAs = (id: string, role: Role) => {
  openSession(personIn(getData(), id), role);
};
let stop: () => void;

beforeEach(async () => {
  localStorage.clear();
  stop = await startStores();
  signInAs("jordan", "employee");
});
afterEach(() => {
  closeSession();
  stop();
});

describe("logging", () => {
  it("saves the entry on this wellness day", () => {
    const before = mine().workoutLog.length;
    expect(logWorkout("squat", { ...sets, notes: "  Felt good  " }).ok).toBe(true);
    expect(mine().workoutLog).toHaveLength(before + 1);
    expect(mine().workoutLog.at(-1)).toMatchObject({
      exerciseId: "squat",
      notes: "Felt good",
      wellnessDay: "2026-12-28",
      loggedAt: "2026-12-28T15:20:00.000Z",
    });
  });
  it("keeps the time of day on an earlier day, and refuses it twice", () => {
    expect(logWorkout("squat", sets, 2)).toMatchObject({
      ok: true,
      entry: { wellnessDay: "2026-12-26", loggedAt: "2026-12-26T15:20:00.000Z" },
    });
    expect(logWorkout("squat", sets, 2)).toMatchObject({
      title: "Workout not saved",
      message: "You’ve already logged this. Edit it in your history instead.",
    });
  });
  it.each([-1, 14, 1.5, Number.NaN])("refuses %d days back", (daysBack) => {
    expect(logWorkout("squat", sets, daysBack)).toMatchObject({ ok: false, field: "daysBack" });
  });
  it("refuses empty numbers and unknown exercises", () => {
    expect(logWorkout("squat", { ...sets, sets: 0 })).toMatchObject({
      message: "Enter sets and reps, minutes or distance",
    });
    expect(logWorkout("nothing", sets).ok).toBe(false);
  });
});

it("edits the numbers but not the time or day, and deletes", () => {
  const [first] = mine().workoutLog;
  if (!first) throw new Error("No entries");
  expect(editWorkout(first.id, { ...sets, weightKg: 501 })).toMatchObject({ field: "weightKg" });
  expect(editWorkout(first.id, { ...sets, weightKg: 20, notes: "Heavier" }).ok).toBe(true);
  expect(mine().workoutLog[0]).toEqual({ ...first, weightKg: 20, notes: "Heavier" });
  expect(deleteWorkout(first.id).ok).toBe(true);
  expect(mine().workoutLog.some((entry) => entry.id === first.id)).toBe(false);
  expect(editWorkout(first.id, sets).ok).toBe(false);
});

it("starts a published program, and starting one ends a pause", () => {
  expect(pauseProgram(true).ok).toBe(true);
  expect(mine().programPaused).toBe(true);
  expect(startProgram("p2").ok).toBe(true);
  expect(mine()).toMatchObject({ programId: "p2", programPaused: false });
  updateData((data) => ({ ...data, programs: data.programs.map((item) => ({ ...item, published: false })) }));
  expect(startProgram("p3").ok).toBe(false);
  expect(mine().programId).toBe("p2");
});

describe("permission", () => {
  const refused = { ok: false, title: "Not allowed" };
  const tryAll = () => {
    const before = getData();
    const id = mine().workoutLog[0]?.id ?? "";
    for (const result of [
      logWorkout("squat", sets),
      editWorkout(id, sets),
      deleteWorkout(id),
      startProgram("p2"),
      pauseProgram(true),
    ])
      expect(result).toMatchObject(refused);
    expect(getData()).toBe(before);
  };
  it.each(["company", "coach", "super"] as const)("is refused in the %s role", (role) => {
    signInAs("rev", role);
    tryAll();
  });
  it("is refused when signed out", () => {
    closeSession();
    tryAll();
  });
  it("is refused while the company is suspended", () => {
    updateData((data) => withCompany(data, "a", { status: "suspended" }));
    tryAll();
  });
});
