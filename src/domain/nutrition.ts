import { refuse, type Result } from "./result";
import type { CalculatorInput, EnergyTarget, EnergyUnit, FoodEntry, Nutrition, WellnessDay } from "./types";

const KJ_PER_CAL = 4.184;
const formulaConstant: Record<CalculatorInput["formula"], number> = { midpoint: -78, female: -161, male: 5 };
const between = (value: number, low: number, high: number) => value >= low && value <= high;

export interface EnergyEstimate {
  resting: number;
  withActivity: number;
  target: number;
}

export const bodyLimits = { age: [18, 90], heightCm: [130, 220], weightKg: [35, 250] } as const;

/** Mifflin-St Jeor. */
export function estimateEnergy(input: CalculatorInput): Result<EnergyEstimate> {
  const { age, heightCm, weightKg, formula, activity, goal } = input;
  if (!between(age, ...bodyLimits.age) || !between(heightCm, ...bodyLimits.heightCm) || !between(weightKg, ...bodyLimits.weightKg))
    return refuse("Enter an age from 18 to 90, height from 130 to 220 cm and weight from 35 to 250 kg.");
  const resting = 10 * weightKg + 6.25 * heightCm - 5 * age + formulaConstant[formula];
  const withActivity = resting * activity;
  return {
    ok: true,
    resting: Math.round(resting),
    withActivity: Math.round(withActivity),
    target: Math.round(Math.max(resting, withActivity * goal) / 10) * 10,
  };
}

export const carbsPct = (target: Pick<EnergyTarget, "proteinPct" | "fatPct">): number =>
  100 - target.proteinPct - target.fatPct;

export const isTargetSplitValid = ({ proteinPct, fatPct }: Pick<EnergyTarget, "proteinPct" | "fatPct">): boolean =>
  between(proteinPct, 15, 35) && between(fatPct, 20, 35);

/** Grams a day, to the nearest gram. */
export const targetGrams = (target: EnergyTarget): Omit<Nutrition, "calories"> => ({
  protein: Math.round((target.calories * target.proteinPct) / 100 / 4),
  carbs: Math.round((target.calories * carbsPct(target)) / 100 / 4),
  fat: Math.round((target.calories * target.fatPct) / 100 / 9),
});

export const caloriesFrom = ({ protein, carbs, fat }: Omit<Nutrition, "calories">): number =>
  Math.round(protein * 4 + carbs * 4 + fat * 9);

export const inUnit = (calories: number, unit: EnergyUnit): number =>
  Math.round(unit === "kJ" ? calories * KJ_PER_CAL : calories);

/** "1,815 Cal" or "7,594 kJ" */
export const formatEnergy = (calories: number, unit: EnergyUnit): string =>
  `${inUnit(calories, unit).toLocaleString("en-AU")} ${unit}`;

export const checkServings = (servings: number): Result =>
  between(servings, 0.25, 20) ? { ok: true } : refuse("Enter between 0.25 and 20 serves", undefined, "servings");

export const checkPlanServings = (servings: number): Result =>
  between(servings, 0.5, 6) ? { ok: true } : refuse("Enter between 0.5 and 6 serves", undefined, "servings");

export interface OwnFoodInput extends Omit<Nutrition, "calories"> {
  name: string;
}
export const checkOwnFood = ({ name, protein, carbs, fat }: OwnFoodInput): Result =>
  name.trim() && [protein, carbs, fat].every((grams) => between(grams, 0, 500))
    ? { ok: true }
    : refuse("Enter a name, and protein, carbs and fat from 0 to 500 g", undefined, name.trim() ? "protein" : "name");

/** An entry holds the values for one serve, so its share of the day is those times the servings. */
export const totalOf = (entries: readonly (Nutrition & { servings: number })[]): Nutrition =>
  entries.reduce<Nutrition>(
    (total, entry) => ({
      calories: total.calories + entry.calories * entry.servings,
      protein: total.protein + entry.protein * entry.servings,
      carbs: total.carbs + entry.carbs * entry.servings,
      fat: total.fat + entry.fat * entry.servings,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );

export const foodOn = (entries: readonly FoodEntry[], day: WellnessDay): FoodEntry[] =>
  entries.filter((entry) => entry.wellnessDay === day);
