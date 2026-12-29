import { foodCatalogue } from "@/data/seed";
import { protectStorage } from "@/data/storageCare";
import { getNow } from "@/data/stores/clockStore";
import { getData, repository, updateData } from "@/data/stores/dataStore";
import { findByBarcode, normaliseBarcode } from "@/domain/barcode";
import {
  copyOfPlan,
  FOOD_DAYS_BACK,
  foodEntry,
  MEAL_TIMES,
  PLAN_NAME_LIMIT,
  recipeAsFood,
} from "@/domain/food";
import { newId } from "@/domain/id";
import {
  caloriesFrom,
  checkOwnFood,
  checkPlanServings,
  checkServings,
  estimateEnergy,
  isTargetSplitValid,
  type OwnFoodInput,
} from "@/domain/nutrition";
import { changeProfile } from "@/domain/profiles";
import { refuse, type Result } from "@/domain/result";
import { logTimes } from "@/domain/time";
import type {
  CalculatorInput,
  EmployeeProfile,
  EnergyTarget,
  Food,
  FoodEntry,
  Id,
  MealPlan,
  MealTime,
  PlannedMeal,
} from "@/domain/types";
import { ownProfile } from "../ownProfile";

const own = () => ownProfile("logFoodAndWorkouts");

function change(profileId: Id, apply: (profile: EmployeeProfile) => EmployeeProfile): { ok: true } {
  updateData((data) => changeProfile(data, profileId, apply));
  return { ok: true };
}
function addEntry(profileId: Id, entry: FoodEntry): { ok: true } {
  void protectStorage();
  return change(profileId, (profile) => ({ ...profile, foodLog: [...profile.foodLog, entry] }));
}
const checkMeal = (meal: string): meal is MealTime => (MEAL_TIMES as readonly string[]).includes(meal);

// Food log

export function logFood(foodId: Id, servings: number, meal: string, daysBack = 0): Result<{ entry: FoodEntry }> {
  const mine = own();
  if (!mine.ok) return mine;
  const food = [...mine.profile.customFoods, ...foodCatalogue].find((item) => item.id === foodId);
  if (!food) return refuse("That food is no longer in the list.", "Food not logged");
  const good = checkServings(servings);
  if (!good.ok) return good;
  if (!checkMeal(meal)) return refuse("Choose a meal", undefined, "meal");
  if (!Number.isInteger(daysBack) || daysBack < 0 || daysBack > FOOD_DAYS_BACK)
    return refuse("Choose this wellness day or one of the 30 before it", "Food not logged");
  const entry = foodEntry(newId(), food, servings, meal, logTimes(getNow(), mine.profile, daysBack));
  addEntry(mine.profileId, entry);
  return { ok: true, entry };
}

export function changeServings(entryId: Id, servings: number): Result {
  const mine = own();
  if (!mine.ok) return mine;
  const good = checkServings(servings);
  if (!good.ok) return good;
  return change(mine.profileId, (profile) => ({
    ...profile,
    foodLog: profile.foodLog.map((entry) => (entry.id === entryId ? { ...entry, servings } : entry)),
  }));
}

export function deleteFood(entryId: Id): Result {
  const mine = own();
  if (!mine.ok) return mine;
  return change(mine.profileId, (profile) => ({
    ...profile,
    foodLog: profile.foodLog.filter((entry) => entry.id !== entryId),
  }));
}

// Barcodes and own foods

/** A valid code with its food, or with null when nobody has added it yet. */
export function lookUpBarcode(value: string): Result<{ code: string; food: Food | null }> {
  const mine = own();
  if (!mine.ok) return mine;
  const code = normaliseBarcode(value);
  if (!code)
    return refuse("That isn’t a valid 13-digit barcode. Check the number and try again.", undefined, "code");
  return { ok: true, code, food: findByBarcode(code, mine.profile.customFoods, foodCatalogue) };
}

/** `barcode` is the unknown code they looked up before, so the same code finds this food next time. */
export function saveOwnFood(input: OwnFoodInput & { serving: string }, barcode: string | null): Result<{ food: Food }> {
  const mine = own();
  if (!mine.ok) return mine;
  const good = checkOwnFood(input);
  if (!good.ok) return good;
  const { protein, carbs, fat } = input;
  const food: Food = {
    id: newId(),
    name: input.name.trim(),
    serving: input.serving.trim() || "1 serve",
    calories: caloriesFrom(input),
    protein,
    carbs,
    fat,
    source: "Entered by you",
    barcode: barcode && normaliseBarcode(barcode),
  };
  change(mine.profileId, (profile) => ({ ...profile, customFoods: [food, ...profile.customFoods] }));
  return { ok: true, food };
}

// Recipes and meal plans

/** Hidden recipes can still be logged from the person's own plans. */
export function logRecipe(recipeId: Id, servings: number, meal: MealTime): Result<{ entry: FoodEntry }> {
  const mine = own();
  if (!mine.ok) return mine;
  const { recipes, mealPlans } = getData();
  const planned = [...mine.profile.mealPlans, ...mealPlans.filter((plan) => plan.published)].some((plan) =>
    plan.meals.some((item) => item.recipeId === recipeId),
  );
  const recipe = recipes.find((item) => item.id === recipeId && (item.published || planned));
  if (!recipe) return refuse("That recipe is no longer available.", "Meal not logged");
  const good = checkServings(servings);
  if (!good.ok) return good;
  const entry = foodEntry(newId(), recipeAsFood(recipe), servings, meal, logTimes(getNow(), mine.profile));
  addEntry(mine.profileId, entry);
  return { ok: true, entry };
}

export async function loadRecipePhoto(recipeId: Id): Promise<Blob | null> {
  const recipe = own().ok ? getData().recipes.find((item) => item.id === recipeId) : undefined;
  return recipe?.photoFileId ? repository.getFile(recipe.photoFileId) : null;
}

export function toggleFavourite(planId: Id): Result {
  const mine = own();
  if (!mine.ok) return mine;
  return change(mine.profileId, (profile) => ({
    ...profile,
    favouritePlanIds: profile.favouritePlanIds.includes(planId)
      ? profile.favouritePlanIds.filter((id) => id !== planId)
      : [...profile.favouritePlanIds, planId],
  }));
}

export function copyPlan(planId: Id): Result<{ plan: MealPlan }> {
  const mine = own();
  if (!mine.ok) return mine;
  const source = getData().mealPlans.find((plan) => plan.id === planId && plan.published);
  if (!source) return refuse("That plan is no longer available.", "Plan not copied");
  const plan = copyOfPlan(source, newId);
  change(mine.profileId, (profile) => ({ ...profile, mealPlans: [plan, ...profile.mealPlans] }));
  return { ok: true, plan };
}

/** Changes one of the person's own plans. */
function changePlan(planId: Id, apply: (plan: MealPlan) => MealPlan): Result {
  const mine = own();
  if (!mine.ok) return mine;
  if (!mine.profile.mealPlans.some((plan) => plan.id === planId))
    return refuse("That plan is no longer in your list.", "Plan not saved");
  return change(mine.profileId, (profile) => ({
    ...profile,
    mealPlans: profile.mealPlans.map((plan) => (plan.id === planId ? apply(plan) : plan)),
  }));
}

export function renamePlan(planId: Id, name: string): Result {
  const clean = name.trim();
  if (!clean || clean.length > PLAN_NAME_LIMIT)
    return refuse(`Enter a plan name of up to ${PLAN_NAME_LIMIT} characters`, "Plan not saved", "name");
  return changePlan(planId, (plan) => ({ ...plan, name: clean }));
}

export function addMeal(planId: Id): Result {
  const recipe = getData().recipes.find((item) => item.published);
  if (!recipe) return refuse("There are no recipes to add yet.", "Meal not added");
  const meal: PlannedMeal = { id: newId(), when: "Snack", recipeId: recipe.id, servings: 1 };
  return changePlan(planId, (plan) => ({ ...plan, meals: [...plan.meals, meal] }));
}

export function changeMeal(planId: Id, mealId: Id, next: Partial<Omit<PlannedMeal, "id">>): Result {
  if (next.servings !== undefined) {
    const good = checkPlanServings(next.servings);
    if (!good.ok) return good;
  }
  if (next.recipeId !== undefined && !getData().recipes.some((item) => item.id === next.recipeId && item.published))
    return refuse("That recipe is no longer available.", "Plan not saved");
  return changePlan(planId, (plan) => ({
    ...plan,
    meals: plan.meals.map((meal) => (meal.id === mealId ? { ...meal, ...next } : meal)),
  }));
}

export const removeMeal = (planId: Id, mealId: Id): Result =>
  changePlan(planId, (plan) => ({ ...plan, meals: plan.meals.filter((meal) => meal.id !== mealId) }));

export function deletePlan(planId: Id): Result {
  const mine = own();
  if (!mine.ok) return mine;
  return change(mine.profileId, (profile) => ({
    ...profile,
    mealPlans: profile.mealPlans.filter((plan) => plan.id !== planId),
    favouritePlanIds: profile.favouritePlanIds.filter((id) => id !== planId),
  }));
}

// Targets

/** Keeps the details for next time. Details outside the limits are not saved. */
export function saveCalculator(calculator: CalculatorInput): Result {
  const mine = own();
  if (!mine.ok) return mine;
  const estimate = estimateEnergy(calculator);
  return estimate.ok ? change(mine.profileId, (profile) => ({ ...profile, calculator })) : estimate;
}

export function saveTarget(calculator: CalculatorInput, split: Pick<EnergyTarget, "proteinPct" | "fatPct">): Result {
  const mine = own();
  if (!mine.ok) return mine;
  const estimate = estimateEnergy(calculator);
  if (!estimate.ok) return estimate;
  if (!isTargetSplitValid(split)) return refuse("Choose 15 to 35% protein and 20 to 35% fat", "Target not saved");
  const { proteinPct, fatPct } = split;
  return change(mine.profileId, (profile) => ({
    ...profile,
    calculator,
    target: { calories: estimate.target, proteinPct, fatPct },
  }));
}
