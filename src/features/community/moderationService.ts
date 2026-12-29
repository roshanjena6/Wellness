import { getNow } from "@/data/stores/clockStore";
import { getData, updateData } from "@/data/stores/dataStore";
import { currentViewer } from "@/data/stores/sessionStore";
import { recordAudit } from "@/domain/audit";
import {
  changeContent,
  findContent,
  liftSuspension as lift,
  suspendAuthor as suspend,
  suspensionKeyOf,
  type ContentRef,
} from "@/domain/community";
import { authorise } from "@/domain/permissions";
import { refuse, type Result } from "@/domain/result";
import type { AppData, Comment, Post } from "@/domain/types";

const allowed = () => authorise(currentViewer(), "moderateCommunity", getData().companies);

function change(apply: (data: AppData) => AppData, action: string): Result {
  updateData((data) => recordAudit(apply(data), getNow(), { role: "super", companyId: null, action }));
  return { ok: true };
}

/** Its author may have deleted it, or another moderator dealt with it, in the meantime. */
function reported(target: ContentRef): Result<{ content: Post | Comment }> {
  const can = allowed();
  if (!can.ok) return can;
  const content = findContent(getData(), target);
  return content && content.reportReason !== null
    ? { ok: true, content }
    : refuse("That report has already been dealt with.", "No longer available");
}

export function removeContent(target: ContentRef): Result {
  const found = reported(target);
  if (!found.ok) return found;
  return change(
    (data) => changeContent(data, target, { removed: true }),
    `Removed content by ${found.content.displayName}`,
  );
}

export function keepContent(target: ContentRef): Result {
  const found = reported(target);
  if (!found.ok) return found;
  return change(
    (data) => changeContent(data, target, { reportReason: null }),
    `Kept content by ${found.content.displayName}`,
  );
}

export function suspendAuthor(target: ContentRef): Result {
  const found = reported(target);
  if (!found.ok) return found;
  const { profileId, displayName } = found.content;
  return change((data) => suspend(data, { profileId, displayName }), `Suspended ${displayName} from the community`);
}

export function liftSuspension(displayName: string): Result {
  const can = allowed();
  if (!can.ok) return can;
  const key = suspensionKeyOf(getData(), displayName);
  return key === null ? can : change((data) => lift(data, key), "Lifted a community suspension");
}
