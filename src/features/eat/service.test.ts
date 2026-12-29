import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { startStores } from "@/data/stores";
import { getData, updateData } from "@/data/stores/dataStore";
import { closeSession, openSession } from "@/data/stores/sessionStore";
import type { CalculatorInput, Role } from "@/domain/types";
import { personIn, profileIn, withCompany } from "@/test/fixtures";
import * as service from "./service";

const mine = () => profileIn(getData(), "profile-a");
const signInAs = (id: string, role: Role) => {
  openSession(personIn(getData(), id), role);
};
const details: CalculatorInput = { age: 38, heightCm: 172, weightKg: 78, formula: "midpoint", activity: 1.375, goal: 1 };
const split = { proteinPct: 30, fatPct: 25 };
const soup = { name: "Mum’s soup", serving: "", protein: 10, carbs: 20, fat: 5 };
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

describe("food log", () => {
  it("logs on this wellness day, or an earlier one at the same time of day", () => {
    expect(service.logFood("f0", 2, "Snack")).toMatchObject({
      entry: { name: "Banana", calories: 105, servings: 2, meal: "Snack", wellnessDay: "2026-12-28" },
    });
    expect(service.logFood("f0", 1, "Snack", 30)).toMatchObject({
      entry: { wellnessDay: "2026-11-28", loggedAt: "2026-11-28T15:20:00.000Z" },
    });
    expect(service.logFood("f0", 1, "Snack", 31).ok).toBe(false);
    expect(service.logFood("nothing", 1, "Snack").ok).toBe(false);
    expect(service.logFood("f0", 1, "Brunch")).toMatchObject({ field: "meal" });
  });
  it.each([0, 0.2, 21, Number.NaN])("refuses %d serves", (servings) => {
    const refused = { message: "Enter between 0.25 and 20 serves", field: "servings" };
    const before = getData();
    expect(service.logFood("f0", servings, "Snack")).toMatchObject(refused);
    expect(service.changeServings("a-food-57", servings)).toMatchObject(refused);
    expect(getData()).toBe(before);
  });
  it("changes servings and deletes", () => {
    service.changeServings("a-food-57", 1.5);
    expect(mine().foodLog.find((entry) => entry.id === "a-food-57")?.servings).toBe(1.5);
    service.deleteFood("a-food-57");
    expect(mine().foodLog.some((entry) => entry.id === "a-food-57")).toBe(false);
  });
});

describe("barcodes", () => {
  it("finds, refuses, and learns a new one from the next own food", () => {
    expect(service.lookUpBarcode("2000000000015")).toMatchObject({ food: { name: "Tuna in springwater" } });
    expect(service.lookUpBarcode("1234567890123")).toMatchObject({
      message: "That isn’t a valid 13-digit barcode. Check the number and try again.",
      field: "code",
    });
    expect(service.lookUpBarcode("9300000000019")).toEqual({ ok: true, code: "9300000000019", food: null });
    expect(service.saveOwnFood(soup, "9300000000019")).toMatchObject({
      food: { calories: 165, serving: "1 serve", source: "Entered by you" },
    });
    expect(service.lookUpBarcode("9300000000019")).toMatchObject({ food: { name: "Mum’s soup" } });
  });
  it("checks own foods", () => {
    expect(service.saveOwnFood({ ...soup, name: " " }, null)).toMatchObject({ field: "name" });
    expect(service.saveOwnFood({ ...soup, fat: Number.NaN }, null).ok).toBe(false);
  });
});

describe("meal plans and recipes", () => {
  const plan = () => {
    const [first] = mine().mealPlans;
    if (!first) throw new Error("No plan");
    return first;
  };
  it("copies, edits and deletes a plan without touching the published one", () => {
    const published = getData().mealPlans;
    expect(service.copyPlan("m1").ok).toBe(true);
    const { id, meals } = plan();
    const mealId = meals[0]?.id ?? "";
    expect(service.renamePlan(id, "  ")).toMatchObject({ field: "name" });
    expect(service.renamePlan(id, " Nights ").ok).toBe(true);
    expect(service.changeMeal(id, mealId, { servings: 6.5 })).toMatchObject({
      message: "Enter between 0.5 and 6 serves",
    });
    expect(service.changeMeal(id, mealId, { servings: 2, when: "Evening", recipeId: "r4" }).ok).toBe(true);
    expect(service.addMeal(id).ok).toBe(true);
    expect(plan()).toMatchObject({ name: "Nights", meals: { length: 5 } });
    expect(plan().meals[0]).toEqual({ id: mealId, servings: 2, when: "Evening", recipeId: "r4" });
    expect(service.removeMeal(id, mealId).ok).toBe(true);
    expect(plan().meals).toHaveLength(4);
    service.toggleFavourite(id);
    expect(mine().favouritePlanIds).toEqual([id]);
    expect(service.deletePlan(id).ok).toBe(true);
    expect(mine()).toMatchObject({ mealPlans: [], favouritePlanIds: [] });
    expect(getData().mealPlans).toBe(published);
  });
  it("changes only the person’s own plans", () => {
    expect(service.renamePlan("m1", "Mine now").ok).toBe(false);
  });
  it("logs a hidden recipe only from a plan", () => {
    updateData((data) => ({
      ...data,
      recipes: data.recipes.map((recipe) => ({ ...recipe, published: false })),
    }));
    expect(service.logRecipe("r1", 1, "Snack")).toMatchObject({
      entry: { name: "Overnight oats with banana", serving: "1 serve", calories: 420 },
    });
    expect(service.logRecipe("r6", 1, "Snack").ok).toBe(false);
  });
});

it("saves the target from the calculator, and refuses details outside the limits", () => {
  expect(service.saveTarget(details, split).ok).toBe(true);
  expect(mine().target).toEqual({ calories: 2180, ...split });
  const before = getData();
  expect(service.saveTarget({ ...details, age: 17 }, split).ok).toBe(false);
  expect(service.saveCalculator({ ...details, weightKg: 20 }).ok).toBe(false);
  expect(service.saveTarget(details, { proteinPct: 40, fatPct: 25 }).ok).toBe(false);
  expect(getData()).toBe(before);
});

describe("permission", () => {
  const tryAll = async () => {
    const before = getData();
    for (const result of [
      service.logFood("f0", 1, "Snack"),
      service.changeServings("a-food-57", 2),
      service.deleteFood("a-food-57"),
      service.lookUpBarcode("2000000000015"),
      service.saveOwnFood(soup, null),
      service.logRecipe("r1", 1, "Snack"),
      service.toggleFavourite("m1"),
      service.copyPlan("m1"),
      service.renamePlan("m1", "Name"),
      service.addMeal("m1"),
      service.changeMeal("m1", "m10", { servings: 2 }),
      service.removeMeal("m1", "m10"),
      service.deletePlan("m1"),
      service.saveCalculator(details),
      service.saveTarget(details, split),
    ])
      expect(result).toMatchObject({ ok: false, title: "Not allowed" });
    expect(await service.loadRecipePhoto("r1")).toBeNull();
    expect(getData()).toBe(before);
  };
  it.each(["company", "coach", "super"] as const)("is refused in the %s role", async (role) => {
    signInAs("rev", role);
    await tryAll();
  });
  it("is refused when signed out", async () => {
    closeSession();
    await tryAll();
  });
  it("is refused while the company is suspended", async () => {
    updateData((data) => withCompany(data, "a", { status: "suspended" }));
    await tryAll();
  });
});
