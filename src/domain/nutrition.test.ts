import { describe, expect, it } from "vitest";
import {
  caloriesFrom,
  carbsPct,
  checkOwnFood,
  checkPlanServings,
  checkServings,
  estimateEnergy,
  formatEnergy,
  isTargetSplitValid,
  targetGrams,
  totalOf,
} from "./nutrition";
import type { CalculatorInput } from "./types";

const input: CalculatorInput = {
  age: 38,
  heightCm: 172,
  weightKg: 78,
  formula: "midpoint",
  activity: 1.375,
  goal: 1,
};

describe("calculator", () => {
  it("gives the check values", () => {
    expect(estimateEnergy(input)).toEqual({ ok: true, resting: 1587, withActivity: 2182, target: 2180 });
  });
  it.each([
    ["female", 1504],
    ["male", 1670],
  ] as const)("uses the %s formula", (formula, resting) => {
    expect(estimateEnergy({ ...input, formula })).toMatchObject({ resting });
  });
  it.each([
    [0.9, 1960],
    [1.1, 2400],
  ] as const)("applies the goal %d", (goal, target) => {
    expect(estimateEnergy({ ...input, goal })).toMatchObject({ target });
  });
  it.each([
    { age: 17 },
    { age: 91 },
    { heightCm: 129 },
    { heightCm: 221 },
    { weightKg: 34 },
    { weightKg: 251 },
    { age: Number.NaN },
  ])("refuses %o", (change) => {
    expect(estimateEnergy({ ...input, ...change })).toMatchObject({
      message: "Enter an age from 18 to 90, height from 130 to 220 cm and weight from 35 to 250 kg.",
    });
  });
  it("never goes below resting energy", () => {
    for (const weightKg of [35, 78, 250])
      for (const age of [18, 90]) {
        const result = estimateEnergy({ ...input, weightKg, age, activity: 1.2, goal: 0.9 });
        expect(result.ok && result.target >= result.resting).toBe(true);
      }
  });
});

describe("targets", () => {
  it("gives carbohydrates the rest", () => {
    const target = { calories: 2200, proteinPct: 25, fatPct: 30 };
    expect(carbsPct(target)).toBe(45);
    expect(targetGrams(target)).toEqual({ protein: 138, carbs: 248, fat: 73 });
  });
  it("limits the split", () => {
    expect(isTargetSplitValid({ proteinPct: 15, fatPct: 35 })).toBe(true);
    expect(isTargetSplitValid({ proteinPct: 36, fatPct: 30 })).toBe(false);
    expect(isTargetSplitValid({ proteinPct: 25, fatPct: 19 })).toBe(false);
  });
});

it("works out calories and kilojoules", () => {
  expect(caloriesFrom({ protein: 10, carbs: 20, fat: 5 })).toBe(165);
  expect(formatEnergy(1815, "Cal")).toBe("1,815 Cal");
  expect(formatEnergy(1815, "kJ")).toBe("7,594 kJ");
});
it("adds up servings", () => {
  const food = { calories: 100, protein: 10, carbs: 5, fat: 2 };
  expect(totalOf([{ ...food, servings: 1.5 }, { ...food, servings: 0.5 }])).toEqual({
    calories: 200,
    protein: 20,
    carbs: 10,
    fat: 4,
  });
});
it("limits servings", () => {
  for (const servings of [0.25, 20]) expect(checkServings(servings).ok).toBe(true);
  for (const servings of [0, 0.24, 20.5, Number.NaN])
    expect(checkServings(servings)).toMatchObject({ message: "Enter between 0.25 and 20 serves" });
  expect(checkPlanServings(0.5).ok).toBe(true);
  expect(checkPlanServings(6.5).ok).toBe(false);
});
it("checks own foods", () => {
  expect(checkOwnFood({ name: "Muffin", protein: 6, carbs: 50, fat: 15 }).ok).toBe(true);
  expect(checkOwnFood({ name: " ", protein: 6, carbs: 50, fat: 15 })).toMatchObject({ field: "name" });
  expect(checkOwnFood({ name: "Muffin", protein: -1, carbs: 50, fat: 15 }).ok).toBe(false);
});
