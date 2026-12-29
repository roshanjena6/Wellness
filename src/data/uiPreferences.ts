import { onOtherTab, readSaved, writeSaved } from "./browserStorage";
import { flag, oneOf, orNull, type Check } from "./checks";

/** Interface choices kept in this browser. They are not app data, so they have their own key. */
const KEY = "workwell:ui";

export type Theme = "device" | "light" | "dark";

export interface UiPreferences {
  /** null until the person chooses, so the width decides. */
  menuCollapsed: boolean | null;
  programView: "list" | "cards";
  historyPageSize: 10 | 25 | 50;
  /** "device" follows the light or dark setting of the phone or computer. */
  theme: Theme;
}
const defaults: UiPreferences = { menuCollapsed: null, programView: "list", historyPageSize: 10, theme: "device" };
const checks: { [Key in keyof UiPreferences]: Check<UiPreferences[Key]> } = {
  menuCollapsed: orNull(flag),
  programView: oneOf("list", "cards"),
  historyPageSize: oneOf(10, 25, 50),
  theme: oneOf("device", "light", "dark"),
};
const isObject: Check<Record<string, unknown>> = (value): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** A damaged choice goes back to its default. The others stay. */
export function loadUiPreferences(): UiPreferences {
  const saved = readSaved(KEY, isObject) ?? {};
  const pick = <Key extends keyof UiPreferences>(key: Key): UiPreferences[Key] => {
    const value = saved[key];
    const check: Check<UiPreferences[Key]> = checks[key];
    return check(value) ? value : defaults[key];
  };
  return {
    menuCollapsed: pick("menuCollapsed"),
    programView: pick("programView"),
    historyPageSize: pick("historyPageSize"),
    theme: pick("theme"),
  };
}

export function saveUiPreferences(change: Partial<UiPreferences>): void {
  writeSaved(KEY, { ...loadUiPreferences(), ...change });
}

/** Calls back when another tab changes a choice. */
export const onUiPreferencesChange = (listener: () => void): (() => void) => onOtherTab(KEY, listener);
