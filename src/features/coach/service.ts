import { getData, repository } from "@/data/stores/dataStore";
import {
  checkExercise,
  checkMealPlan,
  checkProgram,
  checkRecipe,
  gearFor,
  recipesFor,
  type ExerciseDetails,
  type MealDetails,
  type ProgramDetails,
  type RecipeDetails,
} from "@/domain/content";
import { newId } from "@/domain/id";
import { caloriesFrom } from "@/domain/nutrition";
import { refuse, type Result } from "@/domain/result";
import type { AppData, Id } from "@/domain/types";
import { changeAndRecord, platformWide } from "../admin";
import { shrinkPhoto } from "./shrinkPhoto";

const coach = () => platformWide("manageContent");
const gone = () => refuse("That is no longer there.", "No longer available");

/** Changes the one with this id, or puts a new one first. */
const upsert = <Item extends { id: Id }>(items: readonly Item[], id: Id | null, added: Item, change: Partial<Item>): Item[] =>
  id === null ? [added, ...items] : items.map((item) => (item.id === id ? { ...item, ...change } : item));
const done = (id: Id | null, word = "Published") => (id === null ? word : "Edited");

export function saveProgram(id: Id | null, input: ProgramDetails): Result {
  const can = coach();
  if (!can.ok) return can;
  const { programs, exercises } = getData();
  if (id !== null && !programs.some((item) => item.id === id)) return gone();
  const exerciseIds = input.exerciseIds.filter((item) => exercises.some((exercise) => exercise.id === item));
  const details = { ...input, exerciseIds, title: input.title.trim(), description: input.description.trim() };
  const good = checkProgram(details);
  if (!good.ok) return good;
  const saved = { ...details, equipment: gearFor(exerciseIds, exercises) };
  changeAndRecord(can, "all", `${done(id)} program “${saved.title}”`, (data) => ({
    ...data,
    programs: upsert(data.programs, id, { ...saved, id: newId(), published: true }, saved),
  }));
  return good;
}

/** Only exercises added by coaches can be edited. The programs that use one get their gear worked out again. */
export function saveExercise(id: Id | null, input: ExerciseDetails): Result {
  const can = coach();
  if (!can.ok) return can;
  if (id !== null) {
    const exercise = getData().exercises.find((item) => item.id === id);
    if (!exercise) return gone();
    if (exercise.builtIn) return refuse("Built-in exercises can’t be edited.", "Exercise not saved");
  }
  const good = checkExercise(input);
  if (!good.ok) return good;
  const saved = {
    ...input,
    name: input.name.trim(),
    muscleGroup: input.muscleGroup.trim(),
    instructions: input.instructions.trim(),
    safety: input.safety.trim(),
    videoUrl: input.videoUrl.trim() || null,
  };
  changeAndRecord(can, "all", `${done(id, "Added")} exercise “${saved.name}”`, (data) => {
    if (id === null) return { ...data, exercises: [...data.exercises, { ...saved, id: newId(), builtIn: false }] };
    const exercises = data.exercises.map((item) => (item.id === id ? { ...item, ...saved } : item));
    return {
      ...data,
      exercises,
      programs: data.programs.map((program) =>
        program.exerciseIds.includes(id) ? { ...program, equipment: gearFor(program.exerciseIds, exercises) } : program,
      ),
    };
  });
  return good;
}

/** Nothing points at the photo any more, so one that can't be deleted only takes up room. */
async function dropPhoto(id: Id | null | undefined): Promise<void> {
  if (id) await repository.deleteFile(id).catch(() => undefined);
}

export async function saveRecipe(id: Id | null, input: RecipeDetails & { photo: File | null }): Promise<Result> {
  const target = () => {
    const can = coach();
    return can.ok && id !== null && !getData().recipes.some((item) => item.id === id) ? gone() : can;
  };
  const before = target();
  if (!before.ok) return before;
  const { photo, ...typed } = input;
  const details = { ...typed, title: typed.title.trim(), method: typed.method.trim() };
  const good = checkRecipe(details);
  if (!good.ok) return good;

  let photoFileId: Id | null = null;
  if (photo) {
    const small = await shrinkPhoto(photo);
    if (!small) return refuse("That photo couldn’t be read. Try another.", undefined, "photo");
    photoFileId = newId();
    try {
      await repository.putFile(photoFileId, small);
    } catch {
      return refuse("That photo couldn’t be stored in this browser", undefined, "photo");
    }
  }
  // Someone may have signed out while the photo was being stored.
  const can = target();
  if (!can.ok) {
    await dropPhoto(photoFileId);
    return can;
  }
  const oldPhoto = getData().recipes.find((item) => item.id === id)?.photoFileId;
  const saved = {
    ...details,
    calories: caloriesFrom(details),
    source: "Coach estimate",
    ...(photoFileId && { photoFileId }),
  };
  changeAndRecord(can, "all", `${done(id)} recipe “${saved.title}”`, (data) => ({
    ...data,
    recipes: upsert(data.recipes, id, { photoFileId: null, ...saved, id: newId(), published: true }, saved),
  }));
  if (photoFileId) await dropPhoto(oldPhoto);
  return good;
}

export function saveMealPlan(id: Id | null, input: { name: string; meals: readonly MealDetails[] }): Result {
  const can = coach();
  if (!can.ok) return can;
  const { mealPlans, recipes } = getData();
  const plan = mealPlans.find((item) => item.id === id) ?? null;
  if (id !== null && !plan) return gone();
  const good = checkMealPlan(input, recipesFor(plan, recipes));
  if (!good.ok) return good;
  const saved = {
    name: input.name.trim(),
    meals: input.meals.map((meal, index) => ({ ...meal, id: plan?.meals[index]?.id ?? newId() })),
  };
  changeAndRecord(can, "all", `${done(id)} meal plan “${saved.name}”`, (data) => ({
    ...data,
    mealPlans: upsert(data.mealPlans, id, { ...saved, id: newId(), published: true }, saved),
  }));
  return good;
}

const kinds = { programs: "program", recipes: "recipe", mealPlans: "meal plan" } as const;
export type ContentKind = keyof typeof kinds;

/** Hidden content can't be chosen any more. It stays in the plans and history that already use it. */
export function switchPublished(kind: ContentKind, id: Id): Result {
  const can = coach();
  if (!can.ok) return can;
  const item = getData()[kind].find((entry) => entry.id === id);
  if (!item) return gone();
  const name = "title" in item ? item.title : item.name;
  const flip = <Item extends { id: Id; published: boolean }>(items: readonly Item[]): Item[] =>
    items.map((entry) => (entry.id === id ? { ...entry, published: !item.published } : entry));
  const change: Record<ContentKind, (data: AppData) => AppData> = {
    programs: (data) => ({ ...data, programs: flip(data.programs) }),
    recipes: (data) => ({ ...data, recipes: flip(data.recipes) }),
    mealPlans: (data) => ({ ...data, mealPlans: flip(data.mealPlans) }),
  };
  changeAndRecord(can, "all", `${item.published ? "Hid" : "Published"} ${kinds[kind]} “${name}”`, change[kind]);
  return can;
}
