import { refuse, type Result } from "./result";
import type { Company, Id, Person, Role } from "./types";

export type Action =
  | "logFoodAndWorkouts"
  | "changeOwnWellness"
  | "joinChallenges"
  | "useCommunity"
  | "openDocuments"
  | "managePeople"
  | "manageGroups"
  | "viewReports"
  | "changeBranding"
  | "manageChallenges"
  | "manageDocuments"
  | "sendAnnouncements"
  | "manageBadges"
  | "manageContent"
  | "manageCompanies"
  | "viewOverview"
  | "moderateCommunity"
  | "viewAudit"
  | "useOwnAccount";

/** The "Who can do what" table. */
const allowedRoles: Record<Action, readonly Role[]> = {
  logFoodAndWorkouts: ["employee"],
  changeOwnWellness: ["employee"],
  joinChallenges: ["employee"],
  useCommunity: ["employee"],
  openDocuments: ["employee"],
  managePeople: ["company", "super"],
  manageGroups: ["company"],
  viewReports: ["company"],
  changeBranding: ["company"],
  manageChallenges: ["company", "super"],
  manageDocuments: ["company", "super"],
  sendAnnouncements: ["company", "super"],
  manageBadges: ["super"],
  manageContent: ["coach"],
  manageCompanies: ["super"],
  viewOverview: ["super"],
  moderateCommunity: ["super"],
  viewAudit: ["company", "super"],
  useOwnAccount: ["employee", "company", "coach", "super"],
};
/** Platform admins publish these to everyone. A company's own ones belong to that company. */
const sharedByPlatform: readonly Action[] = ["manageChallenges", "manageDocuments", "sendAnnouncements"];

export const canDo = (role: Role, action: Action): boolean => allowedRoles[action].includes(role);

/** The person acting, and the role and company they have chosen. */
export interface Viewer {
  person: Person;
  role: Role;
  companyId: Id;
}

export function companiesFor(person: Person, role: Role, companies: readonly Company[]): Company[] {
  if (person.canUseAllCompanies || (role === "super" && person.roles.includes("super"))) return [...companies];
  return companies.filter((company) => company.id === person.companyId);
}

export const notAllowed = () => refuse("Your account doesn’t have permission to do that", "Not allowed");

/**
 * Every service asks this first. `target` is the company the action changes, or "all" for every company.
 * Leave it out when the action has no company.
 */
export function authorise(
  viewer: Viewer | null,
  action: Action,
  companies: readonly Company[],
  target?: Id | "all",
): Result {
  if (!viewer) return notAllowed();
  const { person, role, companyId } = viewer;
  if (person.status !== "Active" || !person.roles.includes(role) || !canDo(role, action)) return notAllowed();
  if (role === "employee" || role === "company") {
    const company = companiesFor(person, role, companies).find((item) => item.id === companyId);
    if (!company) return notAllowed();
    if (company.status === "suspended" && action !== "useOwnAccount") return notAllowed();
    if (target !== undefined && target !== companyId) return notAllowed();
  }
  if (role === "super" && target !== undefined) {
    const allowed = sharedByPlatform.includes(action)
      ? target === "all"
      : target === "all" || companies.some((company) => company.id === target);
    if (!allowed) return notAllowed();
  }
  return { ok: true };
}

/** Nobody can give the Platform admin role in the app. */
export const grantableRoles: readonly Role[] = ["employee", "company", "coach"];

export function checkRoles(actorId: Id, person: Pick<Person, "id" | "roles"> | null, roles: readonly Role[]): Result {
  if (!roles.length) return refuse("Choose at least one role");
  const given = roles.filter((role) => !person?.roles.includes(role));
  if (given.some((role) => !grantableRoles.includes(role))) return notAllowed();
  if (person?.id === actorId && person.roles.includes("company") && !roles.includes("company"))
    return refuse("You can’t remove your own admin role");
  return { ok: true };
}

export const checkDeactivation = (actorId: Id, personId: Id): Result =>
  actorId === personId ? refuse("You can’t deactivate yourself") : { ok: true };
