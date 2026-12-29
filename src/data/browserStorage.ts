import type { Check } from "./checks";

/** Reads a saved value. Null when it is missing, damaged or blocked. */
export function readSaved<Value>(key: string, check: Check<Value>): Value | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    return check(value) ? value : null;
  } catch {
    return null;
  }
}

/** For small things that can be lost: when storage is full or blocked, they last until the page closes. */
export function writeSaved(key: string, value: unknown): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Saving app data reports the problem to the person. See LocalRepository.
  }
}

/** Calls back when another tab changes the key, or clears everything. */
export function onOtherTab(key: string, listener: () => void): () => void {
  const listen = (event: StorageEvent) => {
    if (event.storageArea === localStorage && (event.key === key || event.key === null)) listener();
  };
  window.addEventListener("storage", listen);
  return () => {
    window.removeEventListener("storage", listen);
  };
}
