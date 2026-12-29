import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Id } from "@/domain/types";

interface FilesDatabase extends DBSchema {
  files: { key: Id; value: Blob };
}
let opening: Promise<IDBPDatabase<FilesDatabase>> | null = null;

function open(): Promise<IDBPDatabase<FilesDatabase>> {
  const forget = () => {
    opening = null;
  };
  opening ??= openDB<FilesDatabase>("workwell", 1, {
    upgrade: (database) => {
      database.createObjectStore("files");
    },
    terminated: forget,
  }).catch((error: unknown) => {
    // Lets the next call try again.
    forget();
    throw error;
  });
  return opening;
}

/** Uploaded documents and recipe photos, kept in IndexedDB because they are too big for localStorage. */
export const fileStorage = {
  get: async (id: Id): Promise<Blob | null> => (await (await open()).get("files", id)) ?? null,
  put: async (id: Id, file: Blob): Promise<void> => {
    await (await open()).put("files", file, id);
  },
  delete: async (id: Id): Promise<void> => {
    await (await open()).delete("files", id);
  },
  clear: async (): Promise<void> => {
    await (await open()).clear("files");
  },
};
export type FileStorage = typeof fileStorage;
