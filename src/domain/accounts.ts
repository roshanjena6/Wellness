import { companiesFor } from "./permissions";
import { refuse, type Refusal, type Result } from "./result";
import type { AppData, Person, SessionState } from "./types";

/** Shown on the sign-in page. It only opens sample accounts whose password hasn't been changed. */
export const DEMO_PASSWORD = "Shift2026!";
const ROUNDS = 120_000;
const MINUTE = 60_000;
export const IDLE_LIMIT = 30 * MINUTE;

export const isEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
export const sameEmail = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();
export const findByEmail = (people: readonly Person[], email: string): Person | null =>
  people.find((person) => sameEmail(person.email, email)) ?? null;

/* Passwords */

export function checkNewPassword(password: string, repeated: string): Result {
  if (password.length < 10 || !/[a-z]/i.test(password) || !/\d/.test(password))
    return refuse("Use at least 10 characters, with a letter and a number", "Password not saved", "password");
  if (password !== repeated) return refuse("The two passwords don’t match", "Password not saved", "repeated");
  return { ok: true };
}

/** PBKDF2 SHA-256, salted with the person id. */
export async function hashPassword(password: string, personId: string): Promise<string> {
  const text = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", text.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: text.encode(personId), iterations: ROUNDS },
    key,
    256,
  );
  return [...new Uint8Array(bits)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function isPasswordRight(person: Person, password: string): Promise<boolean> {
  if (person.passwordHash) return (await hashPassword(password, person.id)) === person.passwordHash;
  return person.isDemo && password === DEMO_PASSWORD;
}

/* Lockout. These use the device clock, not the demo clock. */

export interface SignInAttempts {
  failed: number;
  /** Device time in ms. 0 when not locked. */
  lockedUntil: number;
}
const MOST_TRIES = 5;
const LOCK_TIME = MINUTE;

export const secondsLocked = (attempts: SignInAttempts | undefined, now: number): number =>
  Math.max(0, Math.ceil(((attempts?.lockedUntil ?? 0) - now) / 1000));

export function afterFailedSignIn(attempts: SignInAttempts | undefined, now: number): SignInAttempts {
  const failed = (attempts?.failed ?? 0) + 1;
  return failed >= MOST_TRIES ? { failed: 0, lockedUntil: now + LOCK_TIME } : { failed, lockedUntil: 0 };
}

export const lockedMessage = (seconds: number): Refusal =>
  refuse(
    `Too many tries. Wait ${seconds} ${seconds === 1 ? "second" : "seconds"}, then try again.`,
    "Sign-in is locked",
  );

/** The rows of the sign-in table that depend on the account. Ask only once the password has been checked. */
export function checkCanSignIn(person: Person | null, passwordRight: boolean, data: Pick<AppData, "companies">): Result {
  if (person?.status === "Invited")
    return refuse("Accept your invitation first. It’s in the demo inbox.", "You can’t sign in yet");
  if (!person || !passwordRight)
    return refuse("That email and password don’t match. Check them and try again.", "Sign-in failed", "password");
  if (person.status === "Deactivated")
    return { ...refuse("Your account has been deactivated. Contact your company admin.", "You can’t sign in"), stays: true };
  if (data.companies.some((company) => company.id === person.companyId && company.status === "suspended"))
    return { ...refuse("Your company’s access is paused. Contact your company admin.", "You can’t sign in"), stays: true };
  return { ok: true };
}

/* Email codes. Kept in memory only. */

export interface EmailCode {
  value: string;
  expiresAt: number;
  tries: number;
}
const CODE_LIFE = 10 * MINUTE;
const CODE_TRIES = 5;

export function newEmailCode(now: number): EmailCode {
  const [random = 0] = crypto.getRandomValues(new Uint32Array(1));
  return { value: String(random % 1_000_000).padStart(6, "0"), expiresAt: now + CODE_LIFE, tries: 0 };
}

export function checkEmailCode(
  code: EmailCode | null,
  typed: string,
  now: number,
): { result: Result; code: EmailCode | null } {
  const title = "Code not accepted";
  if (!code || now >= code.expiresAt || code.tries >= CODE_TRIES)
    return { result: refuse("That code has expired. Sign in again for a new one.", title), code: null };
  if (typed.trim() === code.value) return { result: { ok: true }, code: null };
  return {
    result: refuse("That code isn’t right. Check the demo inbox and try again.", title, "code"),
    code: { ...code, tries: code.tries + 1 },
  };
}

/** The sample accounts on the sign-in page. */
export const demoAccounts = (people: readonly Person[]): Person[] =>
  people.filter((person) => person.isDemo && person.status === "Active");

/* The session, checked on every page load and action */

export type SignedOutReason = "none" | "missing" | "deactivated" | "elsewhere" | "idle";
export type SessionCheck =
  | { signedIn: false; reason: SignedOutReason }
  /** `moved` is true when the role or company had to change. */
  | { signedIn: true; person: Person; session: SessionState; moved: boolean };

export function checkSession(
  data: Pick<AppData, "people" | "companies">,
  session: SessionState | null,
  now: number,
): SessionCheck {
  if (!session?.personId) return { signedIn: false, reason: "none" };
  const person = data.people.find((item) => item.id === session.personId);
  if (!person) return { signedIn: false, reason: "missing" };
  if (person.status !== "Active") return { signedIn: false, reason: "deactivated" };
  // A newer session means another tab changed the password, and its data hasn't reached this tab yet.
  if (session.sessionVersion < person.sessionVersion) return { signedIn: false, reason: "elsewhere" };
  const idle = now - Date.parse(session.lastActiveAt ?? "");
  if (!(idle <= IDLE_LIMIT)) return { signedIn: false, reason: "idle" };
  const role = person.roles.includes(session.role) ? session.role : person.roles[0];
  if (!role) return { signedIn: false, reason: "deactivated" };
  const companies = companiesFor(person, role, data.companies);
  const companyId = companies.some((company) => company.id === session.companyId)
    ? session.companyId
    : (person.companyId ?? companies[0]?.id ?? session.companyId);
  const moved = role !== session.role || companyId !== session.companyId;
  return { signedIn: true, person, session: moved ? { ...session, role, companyId } : session, moved };
}
