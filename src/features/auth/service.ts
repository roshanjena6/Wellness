import { firstPageOf, roleOfPath } from "@/app/navigation";
import { useClockStore, getNow } from "@/data/stores/clockStore";
import { getData, updateData, useDataStore } from "@/data/stores/dataStore";
import {
  changeSession,
  closeSession,
  currentSession,
  currentViewer,
  openSession,
  reloadSession,
  touchSession,
  useSessionStore,
} from "@/data/stores/sessionStore";
import { loadAttempts, saveAttempts } from "@/data/signInAttempts";
import {
  afterFailedSignIn,
  checkCanSignIn,
  checkEmailCode,
  checkNewPassword,
  findByEmail,
  hashPassword,
  isEmail,
  isPasswordRight,
  lockedMessage,
  newEmailCode,
  secondsLocked,
  type SignedOutReason,
} from "@/domain/accounts";
import { celebrate } from "@/components/celebration/store";
import { awardBadges } from "@/domain/badges";
import { newId } from "@/domain/id";
import { sendEmail, sendReminders } from "@/domain/notifications";
import { acceptPasswordLink, endEverySession, findPasswordLink, sendResetLink } from "@/domain/passwordLinks";
import { authorise, companiesFor, notAllowed } from "@/domain/permissions";
import { ensureProfile } from "@/domain/profiles";
import { refuse, type Result } from "@/domain/result";
import type { Badge, Id, Person, Role } from "@/domain/types";
import { useAuthStore, type Ending } from "./authStore";

/* Signing in */

/** Browsers only allow hashing over HTTPS or on localhost. */
export const checkHashing = (): Result =>
  "subtle" in crypto
    ? { ok: true }
    : refuse("This browser can only check passwords over HTTPS. Open WorkWell at its secure address.", "Passwords can’t be checked");

/** The role that has the page they wanted, or else their first one. */
function roleFor(person: Person, wanted?: string): Role | undefined {
  const role = wanted === undefined ? null : roleOfPath(wanted);
  return role && person.roles.includes(role) ? role : person.roles[0];
}

function start(person: Person, wanted?: string): void {
  useAuthStore.setState({ pending: null, ending: null, inboxOpen: false });
  openSession(person, roleFor(person, wanted));
  checkSessionNow();
}

export async function signIn(
  email: string,
  password: string,
  wanted?: string,
): Promise<Result<{ needsCode: boolean }>> {
  const locked = secondsLocked(loadAttempts(email), Date.now());
  if (locked) return lockedMessage(locked);
  const canHash = checkHashing();
  if (!canHash.ok) return canHash;

  const found = findByEmail(getData().people, email);
  const right = found !== null && (await isPasswordRight(found, password));
  const data = getData();
  const person = data.people.find((item) => item.id === found?.id) ?? null;
  if (!right && email.trim() && password) {
    const attempts = afterFailedSignIn(loadAttempts(email), Date.now());
    saveAttempts(email, attempts);
    const seconds = secondsLocked(attempts, Date.now());
    if (seconds) return lockedMessage(seconds);
  }
  if (right) saveAttempts(email, null);
  const allowed = checkCanSignIn(person, right, data);
  if (!allowed.ok || !person) return allowed.ok ? notAllowed() : allowed;

  if (!person.mfaEnabled) {
    start(person, wanted);
    return { ok: true, needsCode: false };
  }
  const code = newEmailCode(Date.now());
  useAuthStore.setState({ pending: { personId: person.id, email: person.email, code, wanted }, ending: null });
  updateData((current) =>
    sendEmail(current, getNow(), {
      to: person.email,
      subject: "Your sign-in code",
      body: `Your code is ${code.value}. It works for 10 minutes.`,
    }),
  );
  return { ok: true, needsCode: true };
}

/** `leavesPage` means there is nothing left to try, so the person has to sign in again. */
export function verifyCode(typed: string): Result {
  const { pending } = useAuthStore.getState();
  const { result, code } = checkEmailCode(pending?.code ?? null, typed, Date.now());
  if (!result.ok) {
    useAuthStore.setState({ pending: code && pending ? { ...pending, code } : null });
    return code ? result : { ...result, leavesPage: true };
  }
  const data = getData();
  const person = data.people.find((item) => item.id === pending?.personId) ?? null;
  const allowed = checkCanSignIn(person, true, data);
  if (allowed.ok && person) start(person, pending?.wanted);
  return allowed;
}

/** The demo account list signs in without a password or code. It only opens sample accounts. */
export function signInAsDemo(personId: Id, wanted?: string): Result {
  const data = getData();
  const person = data.people.find((item) => item.id === personId && item.isDemo) ?? null;
  if (!person) return notAllowed();
  const allowed = checkCanSignIn(person, true, data);
  if (allowed.ok) start(person, wanted);
  return allowed;
}

/* Forgotten passwords and invitations */

export const RESET_ANSWER = "If that email has an account, a reset link is in the demo inbox.";

export function requestReset(email: string): Result {
  if (!isEmail(email)) return refuse("Enter your work email", undefined, "email");
  updateData((data) => sendResetLink(data, getNow(), email));
  return { ok: true };
}

const usedLink = () => refuse("That link has been used or replaced. Ask for a new one.", "Password not saved");

export async function setPassword(emailId: Id, password: string, repeated: string): Promise<Result> {
  const link = findPasswordLink(getData(), emailId);
  if (!link) return usedLink();
  const good = checkNewPassword(password, repeated);
  if (!good.ok) return good;
  const canHash = checkHashing();
  if (!canHash.ok) return canHash;
  const hash = await hashPassword(password, link.person.id);

  // Another tab may have used the link, or an admin may have changed the account, in the meantime.
  const data = getData();
  const current = findPasswordLink(data, emailId);
  if (!current) return usedLink();
  const { person } = current;
  const allowed = checkCanSignIn(person.status === "Invited" ? { ...person, status: "Active" } : person, true, data);
  if (!allowed.ok) return allowed;
  updateData((before) => acceptPasswordLink(before, current, hash, getNow(), newId()));
  saveAttempts(person.email, null);
  const saved = getData().people.find((item) => item.id === person.id);
  if (saved) start(saved);
  return { ok: true };
}

/* Signing out */

function end(ending: Ending): void {
  useAuthStore.setState({ ending });
  closeSession();
}
export const signOut = (): void => {
  end({ notice: "You’re signed out.", keepPage: false });
};
export function signOutEverywhere(): Result {
  const viewer = currentViewer();
  const allowed = authorise(viewer, "useOwnAccount", getData().companies);
  if (!allowed.ok || !viewer) return allowed;
  end({ notice: "You’re signed out on every device.", keepPage: false });
  updateData((data) => endEverySession(data, viewer.person.id));
  return allowed;
}

/* Role and company */

export function changeRole(role: Role): Result<{ firstPage: string }> {
  const session = currentSession();
  if (!session.signedIn || !session.person.roles.includes(role)) return notAllowed();
  changeSession({ role });
  checkSessionNow();
  return { ok: true, firstPage: firstPageOf(role) };
}
export function changeCompany(companyId: Id): Result {
  const session = currentSession();
  if (!session.signedIn) return notAllowed();
  const companies = companiesFor(session.person, session.session.role, getData().companies);
  if (!companies.some((company) => company.id === companyId)) return notAllowed();
  changeSession({ companyId });
  checkSessionNow();
  return { ok: true };
}

/* Checks while signed in */

const signedOutElsewhere: Ending = { notice: "You’ve been signed out. Sign in again.", keepPage: true };
const endings: Record<Exclude<SignedOutReason, "none">, Ending> = {
  missing: signedOutElsewhere,
  elsewhere: signedOutElsewhere,
  idle: { notice: "You were signed out after 30 minutes without activity.", keepPage: true },
  deactivated: {
    error: {
      ...refuse("Your account has been deactivated. Contact your company admin.", "You can’t sign in"),
      stays: true,
      leavesPage: true,
    },
    keepPage: false,
  },
};

/** Signs out, or moves to an allowed role and company, when the account no longer matches the session. */
export function checkSessionNow(): void {
  let check = currentSession();
  if (!check.signedIn && check.reason !== "none") {
    // Another tab may have just renewed it, such as after a password change.
    reloadSession();
    check = currentSession();
  }
  if (!check.signedIn) {
    if (check.reason !== "none") end(endings[check.reason]);
    return;
  }
  const { person, session, moved } = check;
  if (moved) changeSession({ role: session.role, companyId: session.companyId });
  if (session.role !== "employee") return;
  let earned: Badge[] = [];
  updateData((data) => {
    const company = data.companies.find((item) => item.id === session.companyId);
    if (!company || company.status === "suspended") return data;
    const ready = ensureProfile(data, person, company, newId());
    // Only the tab being looked at sends reminders and gives badges, so two open tabs don't both do it.
    if (document.visibilityState === "hidden") return ready.data;
    const awarded = awardBadges(ready.data, ready.profileId, getNow());
    earned = awarded.celebrate;
    return sendReminders(awarded.data, ready.profileId, getNow());
  });
  // Several can come at once. One is celebrated, and each has its own notification.
  if (earned[0]) celebrate(earned[0]);
}

/** Checks now, on every change, and twice a minute for the time-out. Returns a function that stops it. */
export function startSessionChecks(): () => void {
  let waiting = false;
  // Waits for the current step to finish, because one action can change the data and then the session.
  const checkSoon = () => {
    if (waiting) return;
    waiting = true;
    queueMicrotask(() => {
      waiting = false;
      checkSessionNow();
    });
  };
  const onActivity = () => {
    checkSessionNow();
    touchSession();
  };
  const stops = [
    useDataStore.subscribe(checkSoon),
    useClockStore.subscribe(checkSoon),
    useSessionStore.subscribe(({ session }, before) => {
      // Signed out in another tab.
      if (!session && before.session && !useAuthStore.getState().ending)
        useAuthStore.setState({ ending: signedOutElsewhere });
      checkSoon();
    }),
  ];
  const timer = setInterval(checkSessionNow, 30_000);
  document.addEventListener("visibilitychange", checkSoon);
  // Capture runs this before the page's own handlers, so a timed-out session ends before the action.
  window.addEventListener("pointerdown", onActivity, true);
  window.addEventListener("keydown", onActivity, true);
  checkSessionNow();
  return () => {
    for (const stop of stops) stop();
    clearInterval(timer);
    document.removeEventListener("visibilitychange", checkSoon);
    window.removeEventListener("pointerdown", onActivity, true);
    window.removeEventListener("keydown", onActivity, true);
  };
}
