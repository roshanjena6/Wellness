import { describe, expect, it } from "vitest";
import { seed } from "@/test/fixtures";
import {
  checkExercise,
  checkMealPlan,
  checkProgram,
  checkRecipe,
  gearFor,
  ingredientsFrom,
  recipesFor,
  STARTING_MEALS,
} from "./content";

const { exercises, recipes } = seed();

describe("gearFor", () => {
  it.each([
    [["push", "plank"], "None"],
    [["squat"], "Dumbbells"],
    [["squat", "hinge", "push"], "Dumbbells"],
  ])("%j needs %s", (ids, gear) => {
    expect(gearFor(ids, exercises)).toBe(gear);
  });
  it("names other gear too", () => {
    const [first] = exercises;
    const band = first ? [{ ...first, id: "band", equipment: "Band" }] : [];
    expect(gearFor(["squat", "band"], [...exercises, ...band])).toBe("Dumbbells, Band");
  });
});

describe("checkProgram", () => {
  const program = {
    title: "Steady",
    description: "",
    level: "Beginner" as const,
    weeks: 4,
    sessionsPerWeek: 3,
    exerciseIds: ["squat"],
  };
  it("accepts the edges", () => {
    expect(checkProgram({ ...program, weeks: 1, sessionsPerWeek: 1 }).ok).toBe(true);
    expect(checkProgram({ ...program, weeks: 52, sessionsPerWeek: 7 }).ok).toBe(true);
  });
  it.each([
    [{ title: " " }, "title"],
    [{ weeks: 0 }, "weeks"],
    [{ weeks: 53 }, "weeks"],
    [{ weeks: Number.NaN }, "weeks"],
    [{ weeks: 1.5 }, "weeks"],
    [{ sessionsPerWeek: 8 }, "sessionsPerWeek"],
    [{ exerciseIds: [] }, "exercises"],
  ])("refuses %j and names the field", (change, field) => {
    expect(checkProgram({ ...program, ...change })).toMatchObject({
      field,
      message: "Add a title, at least one exercise, 1 to 52 weeks and 1 to 7 sessions",
    });
  });
});

describe("checkExercise", () => {
  const exercise = {
    name: "Band pull-apart",
    muscleGroup: "Back",
    equipment: "Band",
    level: "Beginner" as const,
    instructions: "Pull.",
    safety: "",
    videoUrl: "",
  };
  it("needs no safety note or video", () => {
    expect(checkExercise(exercise).ok).toBe(true);
    expect(checkExercise({ ...exercise, videoUrl: "https://video.example/1" }).ok).toBe(true);
  });
  it.each([
    [{ name: "" }, "name"],
    [{ muscleGroup: " " }, "muscleGroup"],
    [{ instructions: "" }, "instructions"],
    [{ videoUrl: "http://video.example" }, "videoUrl"],
    [{ videoUrl: "javascript:alert(1)" }, "videoUrl"],
  ])("refuses %j", (change, field) => {
    expect(checkExercise({ ...exercise, ...change })).toMatchObject({ ok: false, field });
  });
});

describe("recipes", () => {
  const recipe = {
    title: "Toast",
    minutes: 5,
    serves: 1,
    dietaryLabel: "",
    protein: 0,
    carbs: 20,
    fat: 0,
    ingredients: ["Bread"],
    method: "Toast it.",
  };
  it("splits ingredients at semicolons and drops empty ones", () => {
    expect(ingredientsFrom(" 1 egg, beaten;; salt ;")).toEqual(["1 egg, beaten", "salt"]);
  });
  it("accepts 0 g, but not an empty number", () => {
    expect(checkRecipe(recipe).ok).toBe(true);
    expect(checkRecipe({ ...recipe, fat: Number.NaN })).toMatchObject({ field: "fat" });
  });
  it.each([
    [{ title: "" }, "title"],
    [{ minutes: 0 }, "minutes"],
    [{ serves: 0 }, "serves"],
    [{ protein: -1 }, "protein"],
    [{ ingredients: [] }, "ingredients"],
    [{ method: " " }, "method"],
  ])("refuses %j", (change, field) => {
    expect(checkRecipe({ ...recipe, ...change })).toMatchObject({ field, message: "Fill in every field to publish" });
  });
});

describe("meal plans", () => {
  it("starts from recipes in the sample data", () => {
    expect(checkMealPlan({ name: "Nights", meals: STARTING_MEALS }, recipes).ok).toBe(true);
  });
  it("offers a hidden recipe only to a plan that uses it", () => {
    const some = recipes.map((recipe) => ({ ...recipe, published: recipe.id !== "r1" }));
    const plan = { id: "m", name: "", published: true, meals: [{ id: "x", when: "Snack" as const, recipeId: "r1", servings: 1 }] };
    expect(recipesFor(null, some)).toHaveLength(7);
    expect(recipesFor(plan, some)).toHaveLength(8);
    expect(checkMealPlan({ name: "Nights", meals: STARTING_MEALS }, recipesFor(null, some))).toMatchObject({
      field: "recipe0",
    });
  });
  it("needs a name, and serves from 0.5 to 6", () => {
    expect(checkMealPlan({ name: " ", meals: STARTING_MEALS }, recipes)).toMatchObject({ message: "Add a name" });
    const meals = STARTING_MEALS.map((meal, index) => (index === 2 ? { ...meal, servings: 7 } : meal));
    expect(checkMealPlan({ name: "Nights", meals }, recipes)).toMatchObject({ field: "servings2" });
  });
});
