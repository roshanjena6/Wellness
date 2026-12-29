/** Interface choices kept in this browser. They are not app data, so they have their own key. */
const KEY = "workwell:ui";

export interface UiPreferences {
  /** null until the person chooses, so the width decides. */
  menuCollapsed: boolean | null;
}
const defaults: UiPreferences = { menuCollapsed: null };

export function loadUiPreferences(): UiPreferences {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved && typeof saved === "object" && "menuCollapsed" in saved && typeof saved.menuCollapsed === "boolean")
      return { menuCollapsed: saved.menuCollapsed };
  } catch {
    // Damaged or blocked storage: start from the defaults.
  }
  return defaults;
}

export function saveUiPreferences(preferences: UiPreferences): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(preferences));
  } catch {
    // The choice still applies until the page closes.
  }
}
