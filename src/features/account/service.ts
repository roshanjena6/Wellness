import { getNow } from "@/data/stores/clockStore";
import { getData, updateData } from "@/data/stores/dataStore";
import { changeSession, currentViewer } from "@/data/stores/sessionStore";
import { checkNewPassword, hashPassword, isPasswordRight } from "@/domain/accounts";
import { inboxKeyFor } from "@/domain/notifications";
import * as passwords from "@/domain/passwordLinks";
import { authorise, notAllowed, type Viewer } from "@/domain/permissions";
import { changeProfile, clearedProfile, profileIdFor } from "@/domain/profiles";
import { refuse, type Result } from "@/domain/result";
import type { Company, Id } from "@/domain/types";
import { checkHashing } from "../auth/service";

function ownAccount(): Result<{ viewer: Viewer }> {
  const viewer = currentViewer();
  const allowed = authorise(viewer, "useOwnAccount", getData().companies);
  return allowed.ok && viewer ? { ok: true, viewer } : notAllowed();
}

export async function changePassword(current: string, password: string, repeated: string): Promise<Result> {
  const account = ownAccount();
  if (!account.ok) return account;
  const canHash = checkHashing();
  if (!canHash.ok) return canHash;
  const { person } = account.viewer;
  if (!(await isPasswordRight(person, current)))
    return refuse("Your current password isn’t right", "Password not saved", "current");
  const good = checkNewPassword(password, repeated);
  if (!good.ok) return good;
  const hash = await hashPassword(password, person.id);

  // They may have signed out, or changed it in another tab, while it was being hashed.
  const now = ownAccount();
  if (!now.ok) return now;
  if (now.viewer.person.id !== person.id || now.viewer.person.passwordHash !== person.passwordHash) return notAllowed();
  updateData((data) => passwords.changePassword(data, person.id, hash, getNow(), inboxKeyFor(data, now.viewer)));
  const saved = getData().people.find((item) => item.id === person.id);
  // This is saved at once and the data a moment later, so other tabs hear about the session first.
  if (saved) changeSession({ sessionVersion: saved.sessionVersion });
  return { ok: true };
}

export function setEmailCodes(on: boolean): Result {
  const account = ownAccount();
  if (account.ok) updateData((data) => passwords.setEmailCodes(data, account.viewer.person.id, on));
  return account;
}

/** Only the person themselves, in the Employee role, can reach their wellness data. */
function ownProfile(): Result<{ viewer: Viewer; company: Company; profileId: Id }> {
  const account = ownAccount();
  if (!account.ok) return account;
  const { viewer } = account;
  const company = getData().companies.find((item) => item.id === viewer.companyId);
  const profileId = company && viewer.role === "employee" ? profileIdFor(viewer.person, company) : null;
  return company && profileId ? { ok: true, viewer, company, profileId } : notAllowed();
}

export function exportMyData(): Result<{ fileName: string; content: string }> {
  const own = ownProfile();
  if (!own.ok) return own;
  const { person } = own.viewer;
  const { schemaVersion, profiles, notifications } = getData();
  const content = {
    app: "WorkWell",
    schemaVersion,
    exportedAt: getNow(),
    account: { name: `${person.firstName} ${person.lastName}`, email: person.email, company: own.company.name },
    profile: profiles[own.profileId],
    notifications: notifications[own.profileId] ?? [],
  };
  return { ok: true, fileName: "workwell-my-data.json", content: JSON.stringify(content, null, 2) };
}

export function clearMyData(): Result {
  const own = ownProfile();
  if (own.ok)
    updateData((data) => ({
      ...changeProfile(data, own.profileId, clearedProfile),
      notifications: { ...data.notifications, [own.profileId]: [] },
    }));
  return own;
}
