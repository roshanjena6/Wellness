import { readSaved, writeSaved } from "./browserStorage";
import { flag, instant, number, orNull, shape } from "./checks";

const KEY = "workwell:install";
const VISIT = "workwell:visit";
const INSTALLED = "workwell:installed";

export interface InstallChoices {
  /** How many times WorkWell has been opened in this browser. A refresh is the same visit. */
  visits: number;
  /** When the person closed the install card on Today. */
  closedAt: string | null;
}
const check = shape<InstallChoices>({ visits: number, closedAt: orNull(instant) });

export const loadInstallChoices = (): InstallChoices => readSaved(KEY, check) ?? { visits: 0, closedAt: null };

export function saveInstallClosed(closedAt: string): void {
  writeSaved(KEY, { ...loadInstallChoices(), closedAt });
}

/** Whether WorkWell was installed from this browser. Safari never says, so this stays false there. */
export const wasInstalled = (): boolean => readSaved(INSTALLED, flag) ?? false;
export const saveInstalled = (installed: boolean): void => {
  writeSaved(INSTALLED, installed || null);
};

/** Counts this visit once, and says whether it is a new one. The mark lasts until the tab or app closes. */
export function countVisit(): boolean {
  try {
    if (sessionStorage.getItem(VISIT)) return false;
    sessionStorage.setItem(VISIT, "yes");
  } catch {
    return false;
  }
  const choices = loadInstallChoices();
  writeSaved(KEY, { ...choices, visits: choices.visits + 1 });
  return true;
}
