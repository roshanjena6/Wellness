import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isAppData } from "@/data/appDataCheck";
import { startStores } from "@/data/stores";
import { getData, repository } from "@/data/stores/dataStore";
import { changeSession, closeSession, openSession } from "@/data/stores/sessionStore";
import { STARTING_MEALS } from "@/domain/content";
import { peopleOf } from "@/domain/groups";
import type { Role } from "@/domain/types";
import { companyIn, personIn } from "@/test/fixtures";
import { saveExercise, saveMealPlan, saveProgram, saveRecipe, switchPublished } from "./coach/service";
import { addPerson } from "./people/service";
import { addBadge, addCompany, editCompany, switchBadge, switchCompany } from "./platform/service";

// jsdom can't draw. "broken" stands for a file that isn't a picture.
vi.mock("./coach/shrinkPhoto", () => ({
  shrinkPhoto: (file: File) => Promise.resolve(file.name === "broken" ? null : new Blob([file])),
}));

const signInAs = (id: string, role: Role) => {
  openSession(personIn(getData(), id), role);
};
const lastAction = () => getData().audit[0];
const acme = { name: "Acme", timeZone: "Sydney", colour: "#2C7965" } as const;
const program = {
  title: "Steady",
  description: "",
  level: "Beginner",
  weeks: 4,
  sessionsPerWeek: 3,
  exerciseIds: ["squat", "push"],
} as const;
const newProgram = () => ({ ...program, exerciseIds: [...program.exerciseIds] });
const exercise = {
  name: "Band pull-apart",
  muscleGroup: "Back",
  equipment: "Band",
  level: "Beginner",
  instructions: "Pull the band apart.",
  safety: "",
  videoUrl: "",
} as const;
const recipe = {
  title: "Toast",
  minutes: 5,
  serves: 1,
  dietaryLabel: "",
  protein: 4,
  carbs: 20,
  fat: 1,
  ingredients: ["Bread"],
  method: "Toast it.",
  photo: null,
};
const plan = { name: "Rotating roster", meals: STARTING_MEALS };
const badge = { name: "First meal", rule: "food", threshold: 1 } as const;
let stop: () => void;

beforeEach(async () => {
  localStorage.clear();
  stop = await startStores();
});
afterEach(() => {
  closeSession();
  stop();
});

describe("permission", () => {
  const coachActions: [string, () => unknown][] = [
    ["save a program", () => saveProgram(null, newProgram())],
    ["save an exercise", () => saveExercise(null, exercise)],
    ["save a recipe", () => saveRecipe(null, recipe)],
    ["save a meal plan", () => saveMealPlan(null, plan)],
    ["hide content", () => switchPublished("programs", "p1")],
  ];
  const platformActions: [string, () => unknown][] = [
    ["add a company", () => addCompany(acme)],
    ["edit a company", () => editCompany("a", acme)],
    ["suspend a company", () => switchCompany("a")],
    ["add a badge", () => addBadge(badge)],
    ["hide a badge", () => switchBadge("b0")],
  ];
  const refused = async (act: () => unknown) => {
    const before = getData();
    expect(await act()).toMatchObject({ ok: false, title: "Not allowed" });
    expect(getData()).toBe(before);
  };
  it.each([...coachActions, ...platformActions])("a company admin can’t %s", async (_, act) => {
    signInAs("amara", "company");
    await refused(act);
  });
  it.each(coachActions)("a Platform admin can’t %s", async (_, act) => {
    signInAs("lin", "super");
    await refused(act);
  });
  it.each(platformActions)("a coach can’t %s", async (_, act) => {
    signInAs("priya", "coach");
    await refused(act);
  });
});

describe("content", () => {
  beforeEach(() => {
    signInAs("priya", "coach");
  });
  it("publishes a program, works out its gear and records it for every company", () => {
    expect(saveProgram(null, newProgram()).ok).toBe(true);
    expect(getData().programs[0]).toMatchObject({ title: "Steady", equipment: "Dumbbells", published: true });
    expect(lastAction()).toMatchObject({ action: "Published program “Steady”", companyId: null, actor: "Coach" });
    expect(isAppData(getData())).toBe(true);
  });
  it("edits in place, and a hidden program stays hidden", () => {
    switchPublished("programs", "p2");
    expect(lastAction()?.action).toMatch(/^Hid program “/);
    const place = getData().programs.findIndex((item) => item.id === "p2");
    expect(saveProgram("p2", newProgram()).ok).toBe(true);
    expect(getData().programs[place]).toMatchObject({ id: "p2", title: "Steady", published: false });
    expect(getData().programs).toHaveLength(5);
    expect(saveProgram("missing", newProgram()).ok).toBe(false);
  });
  it("adds and edits exercises, and never a built-in one", () => {
    expect(saveExercise(null, exercise).ok).toBe(true);
    const id = getData().exercises.at(-1)?.id ?? "";
    expect(getData().exercises.at(-1)).toMatchObject({ builtIn: false, videoUrl: null });
    saveProgram(null, { ...newProgram(), exerciseIds: [id] });
    expect(getData().programs[0]?.equipment).toBe("Band");
    saveExercise(id, { ...exercise, equipment: "None" });
    expect(getData().programs[0]?.equipment).toBe("None");
    expect(saveExercise("squat", exercise)).toMatchObject({ ok: false, title: "Exercise not saved" });
  });
  it("works out energy, and keeps, replaces and cleans up photos", async () => {
    const photo = (name: string) => new File(["x"], name, { type: "image/png" });
    expect((await saveRecipe(null, { ...recipe, photo: photo("one") })).ok).toBe(true);
    const { id = "", photoFileId: first } = getData().recipes[0] ?? {};
    expect(getData().recipes[0]).toMatchObject({ calories: 105, source: "Coach estimate" });
    expect(await repository.getFile(first ?? "")).not.toBeNull();
    await saveRecipe(id, recipe);
    expect(getData().recipes[0]?.photoFileId).toBe(first);
    await saveRecipe(id, { ...recipe, photo: photo("two") });
    expect(getData().recipes[0]?.photoFileId).not.toBe(first);
    expect(await repository.getFile(first ?? "")).toBeNull();
    expect(await saveRecipe(id, { ...recipe, photo: photo("broken") })).toMatchObject({
      field: "photo",
      message: "That photo couldn’t be read. Try another.",
    });
  });
  it("saves nothing when the coach signs out while a photo is being stored", async () => {
    const saving = saveRecipe(null, { ...recipe, photo: new File(["x"], "one") });
    closeSession();
    expect(await saving).toMatchObject({ ok: false, title: "Not allowed" });
    expect(getData().recipes).toHaveLength(8);
  });
  it("keeps the ids of the meals in a plan", () => {
    const ids = () => getData().mealPlans.find((item) => item.id === "m1")?.meals.map((meal) => meal.id);
    const before = ids();
    expect(saveMealPlan("m1", plan).ok).toBe(true);
    expect(ids()).toEqual(before);
    expect(saveMealPlan(null, plan).ok).toBe(true);
    expect(getData().mealPlans[0]?.name).toBe("Rotating roster");
  });
});

describe("companies", () => {
  beforeEach(() => {
    signInAs("lin", "super");
  });
  it("adds one that is empty and separate", () => {
    const { people, documents, challenges } = getData();
    expect(addCompany(acme)).toMatchObject({ ok: true, name: "Acme" });
    const id = getData().companies.at(-1)?.id ?? "";
    expect(lastAction()).toMatchObject({ action: "Created company", companyId: id });
    expect(peopleOf(getData(), id)).toEqual([]);
    expect(documents.some((item) => item.scope === id) || challenges.some((item) => item.scope === id)).toBe(false);
    expect(getData().people).toBe(people);
    expect(isAppData(getData())).toBe(true);

    changeSession({ companyId: id });
    const kim = { firstName: "Kim", lastName: "Lee", email: "kim@acme.example", employeeId: "", department: "", team: "" };
    expect(addPerson({ ...kim, roles: ["company"] }).ok).toBe(true);
    expect(peopleOf(getData(), id)).toHaveLength(1);
    expect(peopleOf(getData(), "a")).toHaveLength(4);
    // Emails are unique across companies, so nobody can be in two directories.
    expect(addPerson({ ...kim, email: "jordan.pike@redgum.example", roles: ["employee"] })).toMatchObject({ field: "email" });
  });
  it("refuses a used name and edits the rest", () => {
    expect(addCompany({ ...acme, name: "pelican bay foods" }).ok).toBe(false);
    expect(editCompany("d", { name: "Red Gum Logistics", timeZone: "Perth" }).ok).toBe(false);
    expect(editCompany("d", { name: " Pelican Bay ", timeZone: "Perth" }).ok).toBe(true);
    expect(companyIn(getData(), "d")).toMatchObject({ name: "Pelican Bay", timeZone: "Perth" });
  });
  it("suspends and reactivates", () => {
    expect(switchCompany("a")).toMatchObject({ message: "Red Gum Logistics suspended" });
    expect(companyIn(getData(), "a").status).toBe("suspended");
    expect(switchCompany("a")).toMatchObject({ message: "Red Gum Logistics reactivated" });
    expect(lastAction()).toMatchObject({ action: "Reactivated company", companyId: "a" });
  });
});

describe("badges", () => {
  beforeEach(() => {
    signInAs("lin", "super");
  });
  it.each([
    [{ rule: "workout", threshold: 10 }, "Log a workout on 10 wellness days"],
    [{ rule: "streak", threshold: 3 }, "Log a workout 3 wellness days in a row"],
    [{ rule: "food", threshold: 1 }, "Log food on 1 wellness day"],
    [{ rule: "post", threshold: 5 }, "Publish 5 posts"],
  ] as const)("describes %j", (change, description) => {
    expect(addBadge({ name: "New one", ...change }).ok).toBe(true);
    expect(getData().badges.at(-1)).toMatchObject({ description, visible: true });
  });
  it("needs a new name and a number, and can be hidden", () => {
    expect(addBadge({ ...badge, name: "first WORKOUT" })).toMatchObject({ message: "That name is already used" });
    expect(addBadge({ ...badge, threshold: 0 })).toMatchObject({ field: "threshold" });
    expect(switchBadge("b0")).toMatchObject({ badge: { visible: false } });
    expect(lastAction()?.action).toBe("Hid badge “First workout”");
  });
});
