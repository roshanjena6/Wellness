import { useState } from "react";
import { loadUiPreferences, saveUiPreferences, type UiPreferences } from "@/data/uiPreferences";

/** An interface choice that is remembered in this browser. */
export function usePreference<Key extends keyof UiPreferences>(
  key: Key,
): [UiPreferences[Key], (value: UiPreferences[Key]) => void] {
  const [value, setValue] = useState(() => loadUiPreferences()[key]);
  return [
    value,
    (next) => {
      setValue(next);
      const change: Partial<UiPreferences> = {};
      change[key] = next;
      saveUiPreferences(change);
    },
  ];
}
