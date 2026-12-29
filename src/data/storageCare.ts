import { readSaved, writeSaved } from "./browserStorage";
import { flag } from "./checks";

/** Whether the browser has refused to protect saved data. */
const KEY = "workwell:storage-refused";
let asked = false;

/** Asks the browser not to clear saved data when the device runs low on space. Asks once each time the app opens. */
export async function protectStorage(): Promise<void> {
  if (asked) return;
  asked = true;
  try {
    const kept = (await navigator.storage.persisted()) || (await navigator.storage.persist());
    writeSaved(KEY, kept ? null : true);
  } catch {
    // Older browsers, and pages that aren't on HTTPS, can't protect it.
    writeSaved(KEY, true);
  }
}

export interface StorageState {
  bytes: number;
  /** The browser said no, so it may clear saved data. */
  refused: boolean;
}

/** The browser's own estimate leaves out localStorage, where the app data is. */
function localBytes(): number {
  let characters = 0;
  try {
    for (const [key, value] of Object.entries(localStorage)) characters += key.length + String(value).length;
  } catch {
    // Storage is blocked, so nothing is saved.
  }
  return characters * 2;
}

export async function readStorageState(): Promise<StorageState> {
  let usage = 0;
  let kept = false;
  try {
    usage = (await navigator.storage.estimate()).usage ?? 0;
    kept = await navigator.storage.persisted();
  } catch {
    // Older browsers don't say.
  }
  return { bytes: usage + localBytes(), refused: !kept && readSaved(KEY, flag) === true };
}
