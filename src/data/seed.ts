import type { AppData, Food } from "@/domain/types";
import { migrate } from "./migrations";
import foods from "./seed/food-catalogue.json";
import seedData from "./seed/seed-data.json";

/** A fresh copy of the sample data. */
export function loadSeed(): AppData {
  const data = migrate(structuredClone<unknown>(seedData));
  if (!data) throw new Error("The sample data doesn’t match AppData");
  return data;
}

/** Built into the app, never saved. */
export const foodCatalogue: readonly Food[] = foods;
