import { isSafeLink } from "./documents";
import { checkPlanServings } from "./nutrition";
import { refuse, type Result } from "./result";
import type { Exercise, Id, MealPlan, PlannedMeal, Program, Recipe } from "./types";

export const LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;
export const GEAR = ["None", "Dumbbell", "Dumbbells", "Band", "Bench"] as const;
export const DIETARY_LABELS = ["Vegetarian", "Vegan", "Dairy free", "Gluten free"] as const;

const within = (value: number, low: number, high: number) => Number.isInteger(value) && value >= low && value <= high;

/** What a program needs, from its exercises. One dumbbell or two both read as "Dumbbells". */
export function gearFor(exerciseIds: readonly Id[], exercises: readonly Exercise[]): string {
  const gear = exercises
    .filter((exercise) => exerciseIds.includes(exercise.id) && exercise.equipment !== "None")
    .map(({ equipment }) => (equipment === "Dumbbell" ? "Dumbbells" : equipment));
  return [...new Set(gear)].join(", ") || "None";
}

export type ProgramDetails = Pick<
  Program,
  "title" | "description" | "level" | "weeks" | "sessionsPerWeek" | "exerciseIds"
>;
export function checkProgram({ title, exerciseIds, weeks, sessionsPerWeek }: ProgramDetails): Result {
  const wrong = !title.trim()
    ? "title"
    : !within(weeks, 1, 52)
      ? "weeks"
      : !within(sessionsPerWeek, 1, 7)
        ? "sessionsPerWeek"
        : !exerciseIds.length
          ? "exercises"
          : null;
  return wrong
    ? refuse("Add a title, at least one exercise, 1 to 52 weeks and 1 to 7 sessions", undefined, wrong)
    : { ok: true };
}

export type ExerciseDetails = Pick<
  Exercise,
  "name" | "muscleGroup" | "equipment" | "level" | "instructions" | "safety"
> & { videoUrl: string };
export function checkExercise({ name, muscleGroup, instructions, videoUrl }: ExerciseDetails): Result {
  const missing = !name.trim() ? "name" : !muscleGroup.trim() ? "muscleGroup" : !instructions.trim() ? "instructions" : null;
  if (missing) return refuse("Add a name, muscle group and instructions", undefined, missing);
  if (videoUrl.trim() && !isSafeLink(videoUrl.trim()))
    return refuse("Links need to start with https://", undefined, "videoUrl");
  return { ok: true };
}

export type RecipeDetails = Pick<
  Recipe,
  "title" | "minutes" | "serves" | "dietaryLabel" | "protein" | "carbs" | "fat" | "ingredients" | "method"
>;
export const ingredientsFrom = (text: string): string[] =>
  text
    .split(";")
    .map((item) => item.trim())
    .filter(Boolean);

/** A number left empty arrives as NaN, so it is never taken for 0. */
export function checkRecipe(recipe: RecipeDetails): Result {
  const isAmount = (value: number) => Number.isFinite(value) && value >= 0;
  const wrong = !recipe.title.trim()
    ? "title"
    : !(Number.isFinite(recipe.minutes) && recipe.minutes > 0)
      ? "minutes"
      : !(Number.isFinite(recipe.serves) && recipe.serves > 0)
        ? "serves"
        : ((["protein", "carbs", "fat"] as const).find((key) => !isAmount(recipe[key])) ??
          (!recipe.ingredients.length ? "ingredients" : !recipe.method.trim() ? "method" : null));
  return wrong ? refuse("Fill in every field to publish", undefined, wrong) : { ok: true };
}

export type MealDetails = Omit<PlannedMeal, "id">;
/** What the form for a new plan starts with. */
export const STARTING_MEALS: readonly MealDetails[] = [
  { when: "When you wake", recipeId: "r1", servings: 1 },
  { when: "Before shift", recipeId: "r2", servings: 1 },
  { when: "Mid-shift", recipeId: "r3", servings: 1 },
  { when: "After shift", recipeId: "r7", servings: 1 },
];

/** Published recipes, and hidden ones the plan already uses. */
export const recipesFor = (plan: MealPlan | null, recipes: readonly Recipe[]): Recipe[] =>
  recipes.filter((recipe) => recipe.published || plan?.meals.some((meal) => meal.recipeId === recipe.id));

export function checkMealPlan(
  { name, meals }: { name: string; meals: readonly MealDetails[] },
  allowed: readonly Recipe[],
): Result {
  if (!name.trim()) return refuse("Add a name", undefined, "name");
  for (const [index, meal] of meals.entries()) {
    if (!allowed.some((recipe) => recipe.id === meal.recipeId))
      return refuse("Choose a published recipe", undefined, `recipe${index}`);
    const good = checkPlanServings(meal.servings);
    if (!good.ok) return { ...good, field: `servings${index}` };
  }
  return { ok: true };
}
