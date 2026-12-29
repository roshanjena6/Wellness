import { create } from "zustand";
import type { AppData } from "@/domain/types";
import { createLocalRepository } from "../localRepository";
import { StorageFullError } from "../repository";
import { loadSeed } from "../seed";

const SAVE_EVERY = 300;

interface DataState {
  data: AppData;
  /** How many saves in a row the browser has refused. */
  failedSaves: number;
  /** Saved data couldn't be used, so the sample data was loaded instead. */
  recovered: boolean;
  /** Goes up on Reset demo. Use it as a key to drop page numbers, filters and open rows. */
  resets: number;
}
export const useDataStore = create<DataState>(() => ({
  data: loadSeed(),
  failedSaves: 0,
  recovered: false,
  resets: 0,
}));

export const repository = createLocalRepository(() => {
  useDataStore.setState({ recovered: true });
});

export const getData = (): AppData => useDataStore.getState().data;

let timer: ReturnType<typeof setTimeout> | null = null;

/** Saves what is waiting to be saved. */
export async function saveNow(): Promise<void> {
  if (timer === null) return;
  clearTimeout(timer);
  timer = null;
  try {
    await repository.save(getData());
    useDataStore.setState({ failedSaves: 0 });
  } catch {
    useDataStore.setState(({ failedSaves }) => ({ failedSaves: failedSaves + 1 }));
  }
}

/** Only services call this, after checking permission and applying the rule. Return a new object, never a changed one. */
export function updateData(change: (data: AppData) => AppData): void {
  const before = getData();
  const data = change(before);
  if (data === before) return;
  useDataStore.setState({ data });
  timer ??= setTimeout(() => void saveNow(), SAVE_EVERY);
}

/** `onReplaced` runs in the same step as the change, so nothing sees the new data with the old session. */
export async function resetData(onReplaced: (data: AppData) => void = () => undefined): Promise<void> {
  if (timer !== null) clearTimeout(timer);
  timer = null;
  let data: AppData;
  let failedSaves = 0;
  try {
    data = await repository.reset();
  } catch (error) {
    // The page still goes back to the sample data. Files that couldn't be cleared are out of reach without it.
    data = loadSeed();
    if (error instanceof StorageFullError) failedSaves = 1;
  }
  useDataStore.setState(({ resets }) => ({ data, failedSaves, recovered: false, resets: resets + 1 }));
  onReplaced(data);
}

/** Loads the data, then keeps it saved and in step with other tabs. Returns a function that stops it. */
export async function startDataStore(): Promise<() => void> {
  useDataStore.setState({ data: await repository.load() });
  const stopListening = repository.subscribe(() => {
    // A change made here in the last moment is about to be saved, and the last save wins.
    if (timer !== null) return;
    void repository.load().then((data) => {
      if (timer === null) useDataStore.setState({ data });
    });
  });
  const saveBeforeLeaving = () => {
    if (document.visibilityState === "hidden") void saveNow();
  };
  const saveOnClose = () => void saveNow();
  document.addEventListener("visibilitychange", saveBeforeLeaving);
  window.addEventListener("pagehide", saveOnClose);
  return () => {
    stopListening();
    document.removeEventListener("visibilitychange", saveBeforeLeaving);
    window.removeEventListener("pagehide", saveOnClose);
  };
}
