import type { Food, FoodEntry, Id, IsoInstant, MealPlan, MealTime, Nutrition, PlannedMeal, Recipe, WellnessDay } from "./types";
import { totalOf } from "./nutrition";

export const MEAL_TIMES: readonly MealTime[] = [
  "When you wake",
  "Before shift",
  "Mid-shift",
  "After shift",
  "Evening",
  "Snack",
];
/** How many earlier wellness days the food log goes back. */
export const FOOD_DAYS_BACK = 30;

/** The person's own foods first. 12 results, or 5 before typing. A full barcode works too. */
export function findFoods(search: string, ownFoods: readonly Food[], catalogue: readonly Food[]): Food[] {
  const wanted = search.trim().toLowerCase();
  return [...ownFoods, ...catalogue]
    .filter((food) => food.name.toLowerCase().includes(wanted) || (wanted && food.barcode === wanted))
    .slice(0, wanted ? 12 : 5);
}

/** Copies the values for one serve, so later changes to a food or recipe never change the log. */
export const foodEntry = (
  id: Id,
  food: Nutrition & Pick<Food, "name" | "serving" | "source">,
  servings: number,
  meal: MealTime,
  times: { loggedAt: IsoInstant; wellnessDay: WellnessDay },
): FoodEntry => ({
  id,
  name: food.name,
  serving: food.serving,
  calories: food.calories,
  protein: food.protein,
  carbs: food.carbs,
  fat: food.fat,
  source: food.source,
  servings,
  meal,
  ...times,
});

export const recipeAsFood = (recipe: Recipe): Nutrition & Pick<Food, "name" | "serving" | "source"> => ({
  ...recipe,
  name: recipe.title,
  serving: "1 serve",
});

/** How much of the energy comes from each, from 0 to 1. */
export function energyShares({ protein, carbs, fat }: Nutrition): Omit<Nutrition, "calories"> {
  const total = protein * 4 + carbs * 4 + fat * 9 || 1;
  return { protein: (protein * 4) / total, carbs: (carbs * 4) / total, fat: (fat * 9) / total };
}

/** The plan's meals with their recipes. Hidden recipes stay. */
export const mealsOf = (plan: MealPlan, recipes: readonly Recipe[]): { meal: PlannedMeal; recipe: Recipe }[] =>
  plan.meals.flatMap((meal) => {
    const recipe = recipes.find((item) => item.id === meal.recipeId);
    return recipe ? [{ meal, recipe }] : [];
  });

export const planTotal = (plan: MealPlan, recipes: readonly Recipe[]): Nutrition =>
  totalOf(mealsOf(plan, recipes).map(({ meal, recipe }) => ({ ...recipe, servings: meal.servings })));

/** Favourites at the top. The rest keep their order. */
export const favouritesFirst = (plans: readonly MealPlan[], favourites: readonly Id[]): MealPlan[] =>
  [...plans].sort((a, b) => Number(favourites.includes(b.id)) - Number(favourites.includes(a.id)));

export const PLAN_NAME_LIMIT = 50;

export const copyOfPlan = (plan: MealPlan, newId: () => Id): MealPlan => ({
  ...plan,
  id: newId(),
  name: `My ${plan.name.toLowerCase()}`.slice(0, PLAN_NAME_LIMIT),
  meals: plan.meals.map((meal) => ({ ...meal, id: newId() })),
});
