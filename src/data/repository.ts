import type { AppData, Id } from "@/domain/types";

/** The only way to read and write app data and files, so an API can replace this browser's storage later. */
export interface Repository {
  load(): Promise<AppData>;
  /** Rejects with StorageFullError when the browser has no room. */
  save(data: AppData): Promise<void>;
  /** Back to the sample data, with no files. */
  reset(): Promise<AppData>;
  getFile(id: Id): Promise<Blob | null>;
  putFile(id: Id, file: Blob): Promise<void>;
  deleteFile(id: Id): Promise<void>;
  /** Calls back when another tab has saved. */
  subscribe(listener: () => void): () => void;
}

export class StorageFullError extends Error {
  override name = "StorageFullError";
}
