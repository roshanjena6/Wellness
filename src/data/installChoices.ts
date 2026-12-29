import { readSaved, writeSaved } from "./browserStorage";
import { instant, number, orNull, shape } from "./checks";

const KEY = "workwell:install";
const VISIT = "workwell:visit";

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

/** Counts this visit once. The mark lasts until the tab or app closes. */
export function countVisit(): void {
  try {
    if (sessionStorage.getItem(VISIT)) return;
    sessionStorage.setItem(VISIT, "yes");
  } catch {
    return;
  }
  const choices = loadInstallChoices();
  writeSaved(KEY, { ...choices, visits: choices.visits + 1 });
}
