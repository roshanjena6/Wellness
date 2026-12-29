import { readExport } from "@/data/exportedData";
import { getNow } from "@/data/stores/clockStore";
import { getData, updateData } from "@/data/stores/dataStore";
import { changeSession, currentViewer } from "@/data/stores/sessionStore";
import { checkNewPassword, hashPassword, isPasswordRight } from "@/domain/accounts";
import { changesBetween, replaceOwnData, type DataChange } from "@/domain/myData";
import { inboxKeyFor } from "@/domain/notifications";
import * as passwords from "@/domain/passwordLinks";
import { authorise, notAllowed, type Viewer } from "@/domain/permissions";
import { changeProfile, clearedProfile } from "@/domain/profiles";
import { refuse, type Result } from "@/domain/result";
import { checkHashing } from "../auth/service";
import type { AppData } from "@/domain/types";
import { ownProfile } from "../ownProfile";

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

export function exportMyData(): Result<{ fileName: string; content: string }> {
  const own = ownProfile("useOwnAccount");
  if (!own.ok) return own;
  const { person } = own.viewer;
  const { schemaVersion, notifications } = getData();
  const content = {
    app: "WorkWell",
    schemaVersion,
    exportedAt: getNow(),
    account: { name: `${person.firstName} ${person.lastName}`, email: person.email, company: own.company.name },
    profile: own.profile,
    notifications: notifications[own.profileId] ?? [],
  };
  return { ok: true, fileName: "workwell-my-data.json", content: JSON.stringify(content, null, 2) };
}

const IMPORT_LIMIT = 10 * 1024 * 1024;
const notImported = (message: string) => refuse(message, "Data not imported", "file");

/** Checks a file and works out the result, without saving anything. */
function prepareImport(content: string): Result<{ data: AppData; exportedAt: string; changes: DataChange[] }> {
  const own = ownProfile("useOwnAccount");
  if (!own.ok) return own;
  const before = getData();
  const read = readExport(content, before);
  if (read.state === "newer")
    return notImported("This file is from a newer version of WorkWell. Update the app, then try again.");
  if (read.state === "damaged")
    return notImported("This file is damaged or isn’t a WorkWell export. Export your data again and choose the new file.");
  const { email, profile, notifications, exportedAt } = read.exported;
  if (email.toLowerCase() !== own.viewer.person.email.toLowerCase())
    return notImported("This file belongs to a different account. Choose the file you exported yourself.");
  const data = replaceOwnData(before, own.profileId, own.company.id, profile, notifications);
  return { ok: true, data, exportedAt, changes: changesBetween(own.profile, data.profiles[own.profileId] ?? own.profile) };
}

/** Reads a chosen file and says what it would change. Ask before importing it. */
export async function checkImport(
  file: Blob,
): Promise<Result<{ content: string; exportedAt: string; changes: DataChange[] }>> {
  if (file.size > IMPORT_LIMIT) return notImported("This file is too big to be a WorkWell export.");
  let content: string;
  try {
    content = await file.text();
  } catch {
    return notImported("This file couldn’t be opened. Choose it again.");
  }
  const ready = prepareImport(content);
  return ready.ok ? { ok: true, content, exportedAt: ready.exportedAt, changes: ready.changes } : ready;
}

export function importMyData(content: string): Result {
  // Checked again, because the data or the account may have changed since.
  const ready = prepareImport(content);
  if (ready.ok) updateData(() => ready.data);
  return ready;
}

export function clearMyData(): Result {
  const own = ownProfile("useOwnAccount");
  if (own.ok)
    updateData((data) => ({
      ...changeProfile(data, own.profileId, clearedProfile),
      notifications: { ...data.notifications, [own.profileId]: [] },
    }));
  return own;
}
