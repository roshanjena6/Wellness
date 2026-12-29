import { describe, expect, it } from "vitest";
import { challengeIn, NOW, profileIn, seed, workout } from "@/test/fixtures";
import {
  caloriesByDay,
  challengeCompletion,
  dayAxisName,
  exercisesByDay,
  lastDays,
  latestBadge,
  setsSoFar,
  suggestedPrograms,
} from "./progress";

const data = seed();
const today = "2026-12-28";
const jordan = profileIn(data, "profile-a");
const week = lastDays(today, 7);

it("lists the days up to today", () => {
  expect(week).toEqual(["2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28"]);
  expect(lastDays("2027-01-01", 2)).toEqual(["2026-12-31", "2027-01-01"]);
});
it("names the month the days are in", () => {
  expect(dayAxisName(week)).toBe("Day in December");
  expect(dayAxisName(lastDays("2027-01-03", 14))).toBe("Day in December and January");
});

describe("charts from the sample logs", () => {
  it("leaves a day without food as a gap", () => {
    const calories = caloriesByDay(jordan.foodLog, week);
    expect(calories[1]).toBeNull();
    expect(calories[6]).toBe(385);
  });
  it("counts exercises and adds up sets", () => {
    expect(exercisesByDay(jordan.workoutLog, week)).toEqual([0, 0, 2, 0, 3, 4, 0]);
    expect(setsSoFar(jordan.workoutLog, week)).toEqual([0, 0, 6, 6, 15, 27, 27]);
  });
  it("counts a workout without sets as one", () => {
    expect(setsSoFar([workout({ sets: 0, minutes: 20 }), workout()], [today])).toEqual([4]);
  });
});

describe("challenge completion", () => {
  it("shows days with activity for the challenges they joined", () => {
    expect(challengeCompletion(data, jordan, "a", today)).toEqual([
      { id: "c1", title: "December movement", done: 12, outOf: 31, isGoal: false },
      { id: "c4", title: "Company cup", done: 12, outOf: 31, isGoal: false },
    ]);
  });
  it("counts a goal against its own days and stops there", () => {
    const joined = { ...jordan, joinedChallengeIds: ["c3"] };
    expect(challengeIn(data, "c3").goalDays).toBe(5);
    expect(challengeCompletion(data, joined, "a", today)).toMatchObject([{ done: 5, outOf: 5, isGoal: true }]);
  });
  it("leaves out challenges that aren’t running", () => {
    expect(challengeCompletion(data, jordan, "a", "2027-01-01")).toEqual([]);
  });
});

it("finds the latest badge", () => {
  expect(latestBadge(data.badges, {})).toBeNull();
  expect(latestBadge(data.badges, { b2: NOW, b0: NOW })?.id).toBe("b2");
  expect(latestBadge(data.badges, { b0: "2026-12-29T00:00:00.000Z", b2: NOW })?.id).toBe("b0");
});
it("suggests up to three other published programs", () => {
  const found = suggestedPrograms(data.programs, "p1");
  expect(found).toHaveLength(3);
  expect(found.some((program) => program.id === "p1" || !program.published)).toBe(false);
});
