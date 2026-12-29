import type { SignInAttempts } from "@/domain/accounts";
import { readSaved, writeSaved } from "./browserStorage";
import { number, record, shape } from "./checks";

const KEY = "workwell:sign-in-attempts";
const check = record(shape<SignInAttempts>({ failed: number, lockedUntil: number }));
const nameOf = (email: string) => email.trim().toLowerCase();

export function loadAttempts(email: string): SignInAttempts | undefined {
  const all = readSaved(KEY, check) ?? {};
  return Object.hasOwn(all, nameOf(email)) ? all[nameOf(email)] : undefined;
}

/** Null forgets the count, after a sign-in that worked. */
export function saveAttempts(email: string, attempts: SignInAttempts | null): void {
  const others = Object.entries(readSaved(KEY, check) ?? {}).filter(([name]) => name !== nameOf(email));
  writeSaved(KEY, Object.fromEntries(attempts ? [...others, [nameOf(email), attempts]] : others));
}

export const clearAttempts = (): void => {
  writeSaved(KEY, null);
};
