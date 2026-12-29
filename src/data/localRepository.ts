import type { AppData } from "@/domain/types";
import { onOtherTab } from "./browserStorage";
import { fileStorage, type FileStorage } from "./fileStorage";
import { migrate } from "./migrations";
import { StorageFullError, type Repository } from "./repository";
import { loadSeed } from "./seed";

export const DATA_KEY = "workwell:data";
export const BACKUP_KEY = "workwell:data:backup";

function readText(): string | null {
  try {
    return localStorage.getItem(DATA_KEY);
  } catch {
    return null;
  }
}
function parse(saved: string): AppData | null {
  try {
    return migrate(JSON.parse(saved));
  } catch {
    return null;
  }
}

/** Sets damaged data aside. It moves rather than copies, because two copies may not fit. */
function backUp(saved: string): void {
  try {
    localStorage.removeItem(DATA_KEY);
    localStorage.setItem(BACKUP_KEY, saved);
  } catch {
    // An older backup is in the way, or storage is blocked. Putting the data back keeps the only copy.
    try {
      localStorage.setItem(DATA_KEY, saved);
    } catch {
      // Nothing more can be done here.
    }
  }
}

/** Keeps everything in this browser. `onDamaged` hears when saved data couldn't be used. */
export function createLocalRepository(onDamaged: () => void, files: FileStorage = fileStorage): Repository {
  // Writes before the first await, so a save still finishes while the page is closing.
  const save = (data: AppData): Promise<void> => {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(data));
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(new StorageFullError("The browser didn’t save the data", { cause: error }));
    }
  };
  return {
    save,
    load() {
      const saved = readText();
      const data = saved === null ? loadSeed() : parse(saved);
      if (data) return Promise.resolve(data);
      backUp(saved ?? "");
      onDamaged();
      return Promise.resolve(loadSeed());
    },
    async reset() {
      const data = loadSeed();
      // The data goes last, so other tabs hear about it together with the change of session that follows.
      const problem: unknown = await files.clear().then(
        () => null,
        (error: unknown) => error,
      );
      await save(data);
      if (problem) throw problem;
      return data;
    },
    getFile: (id) => files.get(id),
    putFile: (id, file) => files.put(id, file),
    deleteFile: (id) => files.delete(id),
    // Skips data this tab can't read. A newer version of the app may be open beside it, and load() would move its data away.
    subscribe: (listener) =>
      onOtherTab(DATA_KEY, () => {
        const saved = readText();
        if (saved !== null && parse(saved)) listener();
      }),
  };
}
