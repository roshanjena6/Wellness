import { describe, expect, it } from "vitest";
import { workout } from "@/test/fixtures";
import {
  checkDuplicate,
  checkWorkout,
  describeWorkout,
  lastWeek,
  newestFirst,
  sessionsInLastWeek,
  startingNumbers,
} from "./workouts";

const none = { sets: 0, reps: 0, weightKg: 0, minutes: 0, distanceKm: 0 };
const today = "2026-12-28";

describe("what an entry needs", () => {
  it.each([{ sets: 3, reps: 10 }, { minutes: 20 }, { distanceKm: 2.5 }])("accepts %o", (numbers) => {
    expect(checkWorkout({ ...none, ...numbers }).ok).toBe(true);
  });
  it.each([{}, { sets: 3 }, { reps: 10 }, { weightKg: 20 }, { minutes: -5 }, { minutes: 20, weightKg: Number.NaN }])(
    "refuses %o",
    (numbers) => {
      expect(checkWorkout({ ...none, ...numbers })).toMatchObject({
        title: "Workout not saved",
        message: "Enter sets and reps, minutes or distance",
      });
    },
  );
  it.each([
    ["sets", 50, "Enter 50 sets or fewer"],
    ["reps", 500, "Enter 500 reps or fewer"],
    ["weightKg", 500, "Enter 500 kg or less"],
    ["minutes", 600, "Enter 600 minutes or fewer"],
    ["distanceKm", 200, "Enter 200 km or less"],
  ] as const)("limits %s to %d", (field, most, message) => {
    const numbers = { ...none, sets: 3, reps: 10 };
    expect(checkWorkout({ ...numbers, [field]: most }).ok).toBe(true);
    expect(checkWorkout({ ...numbers, [field]: most + 1 })).toMatchObject({ message, field });
  });
});

describe("duplicates", () => {
  it("refuses the same numbers at the same minute", () => {
    expect(checkDuplicate(workout({ loggedAt: "2026-12-28T15:20:45Z" }), [workout()], today)).toMatchObject({
      message: "You’ve already logged this. Edit it in your history instead.",
    });
  });
  it("allows them later the same day, or with other numbers", () => {
    expect(checkDuplicate(workout({ loggedAt: "2026-12-28T15:21:00Z" }), [workout()], today).ok).toBe(true);
    expect(checkDuplicate(workout({ reps: 8 }), [workout()], today).ok).toBe(true);
    expect(checkDuplicate(workout({ exerciseId: "push" }), [workout()], today).ok).toBe(true);
  });
  it("refuses them at any time for an earlier day", () => {
    const old = workout({ wellnessDay: "2026-12-26", loggedAt: "2026-12-26T09:00:00Z" });
    expect(checkDuplicate({ ...old, loggedAt: "2026-12-26T15:20:00Z" }, [old], today).ok).toBe(false);
  });
});

it("describes the result", () => {
  expect(describeWorkout({ ...none, sets: 3, reps: 10, weightKg: 8 })).toBe("3 × 10, 8 kg");
  expect(describeWorkout({ ...none, minutes: 20, distanceKm: 1.5 })).toBe("20 min, 1.5 km");
});
it("counts wellness days, not entries, in the last seven days", () => {
  const on = (wellnessDay: string) => workout({ wellnessDay });
  const log = [on("2026-12-28"), on("2026-12-28"), on("2026-12-22"), on("2026-12-21"), on("2026-12-29")];
  expect(sessionsInLastWeek(log, today)).toBe(2);
});
it("starts with minutes for a walk, plank or stretch, and sets for the rest", () => {
  expect(startingNumbers("walk")).toEqual({ ...none, minutes: 20 });
  expect(startingNumbers("plank")).toEqual({ ...none, minutes: 3 });
  expect(startingNumbers("squat")).toEqual({ ...none, sets: 3, reps: 10 });
});
it("shows which of the last seven wellness days have a workout", () => {
  const week = lastWeek([workout({ wellnessDay: "2026-12-22" }), workout({ wellnessDay: "2026-12-21" })], today);
  expect(week).toHaveLength(7);
  expect(week.filter((item) => item.done)).toEqual([{ day: "2026-12-22", done: true }]);
  expect(week.at(-1)?.day).toBe(today);
});
it("lists the newest first and keeps the order of entries from the same moment", () => {
  const at = (id: string, loggedAt: string) => workout({ id, loggedAt });
  const log = [at("old", "2026-12-20T06:00:00Z"), at("a", "2026-12-27T06:00:00Z"), at("b", "2026-12-27T06:00:00.000Z")];
  expect(newestFirst(log).map((entry) => entry.id)).toEqual(["a", "b", "old"]);
});
