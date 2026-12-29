import { expect, it } from "vitest";
import { foodCatalogue } from "@/data/seed";
import { seed } from "@/test/fixtures";
import { copyOfPlan, energyShares, favouritesFirst, findFoods, mealsOf, planTotal } from "./food";
import type { Food, MealPlan } from "./types";

const { recipes, mealPlans } = seed();
const [steady, early] = mealPlans as [MealPlan, MealPlan];
const mine = { ...(foodCatalogue[0] as Food), id: "mine", name: "Banana bread", barcode: "9300000000019" };

it("lists 5 foods before typing and up to 12 after, own foods first", () => {
  expect(findFoods("", [], foodCatalogue)).toHaveLength(5);
  expect(findFoods("a", [], foodCatalogue)).toHaveLength(12);
  expect(findFoods("BANANA ", [mine], foodCatalogue).map((food) => food.name).slice(0, 2)).toEqual([
    "Banana bread",
    "Banana",
  ]);
  expect(findFoods("9300000000019", [mine], foodCatalogue)).toEqual([mine]);
  expect(findFoods("nothing like this", [mine], foodCatalogue)).toEqual([]);
});

it("adds up a plan for the day", () => {
  expect(planTotal(steady, recipes)).toMatchObject({ calories: 1520, protein: 92 });
  expect(planTotal(early, recipes)).toMatchObject({ calories: 1520, protein: 97 });
  const double = { ...steady, meals: steady.meals.map((meal) => ({ ...meal, servings: 2 })) };
  expect(planTotal(double, recipes).calories).toBe(3040);
});
it("keeps hidden recipes in a plan and skips missing ones", () => {
  const hidden = recipes.filter((recipe) => recipe.id !== "r1").map((recipe) => ({ ...recipe, published: false }));
  expect(mealsOf(steady, hidden)).toHaveLength(3);
});
it("puts favourites at the top and keeps the rest in order", () => {
  expect(favouritesFirst(mealPlans, ["m2"]).map((plan) => plan.id)).toEqual(["m2", "m1"]);
  expect(favouritesFirst(mealPlans, []).map((plan) => plan.id)).toEqual(["m1", "m2"]);
});
it("copies a plan with new ids", () => {
  let next = 0;
  const copy = copyOfPlan(steady, () => `new-${next++}`);
  expect(copy.name).toBe("My night shift steady");
  expect(copy.id).toBe("new-0");
  expect(new Set([...copy.meals, ...steady.meals].map((meal) => meal.id)).size).toBe(8);
});
it("splits energy by where it comes from", () => {
  expect(energyShares({ calories: 0, protein: 10, carbs: 10, fat: 0 })).toEqual({ protein: 0.5, carbs: 0.5, fat: 0 });
  expect(energyShares({ calories: 0, protein: 0, carbs: 0, fat: 0 })).toEqual({ protein: 0, carbs: 0, fat: 0 });
});
