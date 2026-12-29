import type { AppData } from "@/domain/types";
import { isAppData } from "./appDataCheck";

type Saved = Record<string, unknown>;
const isSaved = (value: unknown): value is Saved =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const withProfiles = (data: Saved, added: Saved): unknown =>
  isSaved(data["profiles"])
    ? Object.fromEntries(
        Object.entries(data["profiles"]).map(([id, profile]) => [id, isSaved(profile) ? { ...profile, ...added } : profile]),
      )
    : data["profiles"];

/** `migrations[n]` turns version n into version n + 1. Add one for every change to the shape of AppData. */
const migrations: Readonly<Record<number, (data: Saved) => Saved>> = {
  // Remembers whether a profile's badges have been checked, so the first check can be quiet.
  1: (data) => ({ ...data, schemaVersion: 2, profiles: withProfiles(data, { badgesInitialised: false }) }),
  // Your details on the You page can include a gender.
  2: (data) => ({ ...data, schemaVersion: 3, profiles: withProfiles(data, { gender: "" }) }),
};

/** Brings saved data up to date. Null when it is damaged or from a version this app doesn't know. */
export function migrate(saved: unknown): AppData | null {
  let data = saved;
  while (isSaved(data) && !isAppData(data)) {
    const step = migrations[Number(data["schemaVersion"])];
    if (!step) return null;
    data = step(data);
  }
  return isAppData(data) ? data : null;
}
