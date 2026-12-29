import { create } from "zustand";
import { checkSession, type SessionCheck } from "@/domain/accounts";
import type { Viewer } from "@/domain/permissions";
import type { Person, Role, SessionState } from "@/domain/types";
import { role } from "../appDataCheck";
import { onOtherTab, readSaved, writeSaved } from "../browserStorage";
import { instant, number, orNull, shape, text } from "../checks";
import { getData } from "./dataStore";

const KEY = "workwell:session";
const check = shape<SessionState>({
  personId: orNull(text),
  sessionVersion: number,
  lastActiveAt: orNull(instant),
  role,
  companyId: text,
});
/** How often activity is saved. Often enough for a 30 minute limit. */
const TOUCH_EVERY = 15_000;

/** Who is signed in. Null when nobody is. */
export const useSessionStore = create<{ session: SessionState | null }>(() => ({ session: null }));

function setSession(session: SessionState | null): void {
  useSessionStore.setState({ session });
  writeSaved(KEY, session);
}

/** Starts a session. The caller has already checked the password or code. */
export function openSession(person: Person, role: Role = person.roles[0] ?? "employee"): void {
  setSession({
    personId: person.id,
    sessionVersion: person.sessionVersion,
    lastActiveAt: new Date().toISOString(),
    role,
    companyId: person.companyId ?? getData().companies[0]?.id ?? "",
  });
}
export const closeSession = (): void => {
  setSession(null);
};

/** Role, company and version changes. Callers check them first. */
export function changeSession(change: Partial<Pick<SessionState, "role" | "companyId" | "sessionVersion">>): void {
  const { session } = useSessionStore.getState();
  if (session) setSession({ ...session, ...change });
}

/** Records a click or key press. A session that has already timed out stays timed out. */
export function touchSession(): void {
  const { session } = useSessionStore.getState();
  if (!session || !currentSession().signedIn) return;
  if (Date.now() - Date.parse(session.lastActiveAt ?? "") < TOUCH_EVERY) return;
  setSession({ ...session, lastActiveAt: new Date().toISOString() });
}

/** Checks the account against the data as it is now. Run it on every page load and action. */
export const currentSession = (): SessionCheck =>
  checkSession(getData(), useSessionStore.getState().session, Date.now());

/** The person acting, for permission checks in services. Null when nobody is signed in. */
export function currentViewer(): Viewer | null {
  const result = currentSession();
  return result.signedIn
    ? { person: result.person, role: result.session.role, companyId: result.session.companyId }
    : null;
}

/** Picks up what another tab saved. This tab keeps its own role and company. */
export function reloadSession(): void {
  const saved = readSaved(KEY, check);
  const { session } = useSessionStore.getState();
  const samePerson = saved && session && saved.personId === session.personId;
  useSessionStore.setState({
    session: samePerson ? { ...saved, role: session.role, companyId: session.companyId } : saved,
  });
}

/** Loads the session and follows sign-in, sign-out and activity in other tabs. Each tab keeps its own role and company. */
export function startSessionStore(): () => void {
  useSessionStore.setState({ session: readSaved(KEY, check) });
  return onOtherTab(KEY, reloadSession);
}
