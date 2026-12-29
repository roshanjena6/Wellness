/**
 * Stands in for sign-in until Phase 3: it signs in the Demo Reviewer, who has every role and company.
 * Phase 3 replaces this file with a service that checks each change of role and company.
 */
import { getData } from "@/data/stores/dataStore";
import { changeSession, currentSession, openSession } from "@/data/stores/sessionStore";
import type { Id, Role } from "@/domain/types";
import { roleOfPath } from "../navigation";

export function startPreviewSession(): void {
  const reviewer = getData().people.find((person) => person.canUseAllCompanies);
  if (!currentSession().signedIn && reviewer) openSession(reviewer);
  const role = roleOfPath(window.location.pathname);
  if (role) changeSession({ role });
}

export const setRole = (role: Role): void => {
  changeSession({ role });
};
export const setCompany = (companyId: Id): void => {
  changeSession({ companyId });
};
