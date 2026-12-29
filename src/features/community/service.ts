import { getNow } from "@/data/stores/clockStore";
import { getData, updateData } from "@/data/stores/dataStore";
import {
  addComment as addCommentTo,
  addPost,
  changeContent,
  checkCommentText,
  checkDisplayName,
  checkPostText,
  findContent,
  isSuspended,
  notifyAuthor,
  toggleSupport,
  type ContentRef,
} from "@/domain/community";
import { notAllowed } from "@/domain/permissions";
import { changeProfile } from "@/domain/profiles";
import { refuse, type Result } from "@/domain/result";
import type { Comment, Id, Post } from "@/domain/types";
import { ownProfile } from "../ownProfile";

const gone = () => refuse("That post or comment has been removed.", "No longer available");
const ref = (postId: Id, commentId: Id | null = null): ContentRef => ({ postId, commentId });

export function joinCommunity(displayName: string): Result {
  const own = ownProfile("useCommunity");
  if (!own.ok) return own;
  if (isSuspended(getData(), own.profileId)) return notAllowed();
  const good = checkDisplayName(getData(), own.profileId, displayName);
  if (!good.ok) return good;
  updateData((data) =>
    changeProfile(data, own.profileId, (profile) => ({ ...profile, alias: displayName.trim(), inCommunity: true })),
  );
  return { ok: true };
}

type Member = Pick<Post, "profileId" | "displayName"> & { profileId: Id };

/** Only people who have joined, and aren't suspended, can do anything here. */
function member(): Result<{ me: Member }> {
  const own = ownProfile("useCommunity");
  if (!own.ok) return own;
  const { profileId, profile } = own;
  if (!profile.inCommunity || isSuspended(getData(), profileId)) return notAllowed();
  return { ok: true, me: { profileId, displayName: profile.alias } };
}
function memberAnd(target: ContentRef): Result<{ me: Member; content: Post | Comment; isMine: boolean }> {
  const allowed = member();
  if (!allowed.ok) return allowed;
  const content = findContent(getData(), target);
  return content ? { ...allowed, content, isMine: content.profileId === allowed.me.profileId } : gone();
}

export function publishPost(text: string): Result {
  const allowed = member();
  if (!allowed.ok) return allowed;
  const good = checkPostText(text, true);
  if (good.ok) updateData((data) => addPost(data, allowed.me, text, getNow()));
  return good;
}

export function editPost(id: Id, text: string): Result {
  const found = memberAnd(ref(id));
  if (!found.ok) return found;
  if (!found.isMine) return notAllowed();
  const good = checkPostText(text, false);
  if (good.ok) updateData((data) => changeContent(data, ref(id), { text: text.trim() }));
  return good;
}

/** People delete only their own posts and comments. */
export function deleteContent(target: ContentRef): Result {
  const found = memberAnd(target);
  if (!found.ok) return found;
  if (!found.isMine) return notAllowed();
  updateData((data) => changeContent(data, target, { removed: true }));
  return { ok: true };
}

/** A second report leaves the first reason in place. */
export function reportContent(target: ContentRef): Result {
  const found = memberAnd(target);
  if (!found.ok) return found;
  if (found.isMine) return notAllowed();
  if (found.content.reportReason === null)
    updateData((data) => changeContent(data, target, { reportReason: "Reported by a member" }));
  return { ok: true };
}

export function supportPost(id: Id): Result {
  const found = memberAnd(ref(id));
  if (!found.ok) return found;
  const { me, content } = found;
  updateData((data) => {
    const had = data.supportedPostIds[me.profileId]?.includes(id);
    const next = toggleSupport(data, me.profileId, id);
    return had ? next : notifyAuthor(next, me, id, getNow(), "supported", content.text);
  });
  return { ok: true };
}

export function addComment(postId: Id, text: string): Result {
  const found = memberAnd(ref(postId));
  if (!found.ok) return found;
  const good = checkCommentText(text);
  if (good.ok)
    updateData((data) =>
      notifyAuthor(addCommentTo(data, found.me, postId, text), found.me, postId, getNow(), "commented on", text.trim()),
    );
  return good;
}
