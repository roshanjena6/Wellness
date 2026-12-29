import { refuse, type Result } from "./result";
import type { AppData, Comment, Id, IsoInstant, Post } from "./types";

type Author = Pick<Post, "profileId" | "displayName">;

/** Sample authors have no profile, so their display name stands in for one. */
export const suspensionKey = ({ profileId, displayName }: Author): string =>
  profileId ?? `name:${displayName.toLowerCase()}`;
const isBy = (author: Author, key: string) => suspensionKey(author) === key;

export const isSuspended = (data: Pick<AppData, "communitySuspensions">, profileId: Id): boolean =>
  profileId in data.communitySuspensions;

/** 3 to 24 characters, and unique whatever the capitals. Sample authors' names are taken too. */
export function checkDisplayName(data: AppData, profileId: Id, name: string): Result {
  const wanted = name.trim();
  if (wanted.length < 3) return refuse("Choose a display name with at least 3 characters", undefined, "displayName");
  if (wanted.length > 24) return refuse("Choose a display name with 24 characters or fewer", undefined, "displayName");
  const others = [
    ...Object.entries(data.profiles)
      .filter(([id]) => id !== profileId)
      .map(([, profile]) => profile.alias),
    ...data.posts.flatMap((post) => [post, ...post.comments]).flatMap((item) => (item.profileId ? [] : [item.displayName])),
  ];
  return others.some((other) => other.toLowerCase() === wanted.toLowerCase())
    ? refuse("Someone already uses that name. Choose another.", undefined, "displayName")
    : { ok: true };
}

export function checkPostText(text: string, isNew: boolean): Result {
  if (!text.trim()) return refuse(isNew ? "Write something first" : "A post can’t be empty", undefined, "text");
  return text.trim().length > 500 ? refuse("Keep posts to 500 characters", undefined, "text") : { ok: true };
}
export function checkCommentText(text: string): Result {
  if (!text.trim()) return refuse("Write a comment first", undefined, "comment");
  return text.trim().length > 300 ? refuse("Keep comments to 300 characters", undefined, "comment") : { ok: true };
}

export interface PublicComment {
  id: Id;
  displayName: string;
  text: string;
  isYours: boolean;
}
export interface PublicPost extends PublicComment {
  createdAt: IsoInstant;
  supports: number;
  isSupported: boolean;
  comments: PublicComment[];
}

/** What members may see. Profile ids, which lead to an employer, never reach a component. Newest first. */
export function publicPosts(data: AppData, profileId: Id): PublicPost[] {
  const supported = data.supportedPostIds[profileId] ?? [];
  const publicComment = ({ id, displayName, text, profileId: author }: Comment): PublicComment => ({
    id,
    displayName,
    text,
    isYours: author === profileId,
  });
  return data.posts
    .filter((post) => !post.removed)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .map((post) => ({
      id: post.id,
      displayName: post.displayName,
      text: post.text,
      isYours: post.profileId === profileId,
      createdAt: post.createdAt,
      supports: post.supports,
      isSupported: supported.includes(post.id),
      comments: post.comments.filter((comment) => !comment.removed).map(publicComment),
    }));
}

/** One support per person per post. Pressing again removes it. */
export function toggleSupport(data: AppData, profileId: Id, postId: Id): AppData {
  if (!data.posts.some((post) => post.id === postId && !post.removed)) return data;
  const supported = data.supportedPostIds[profileId] ?? [];
  const had = supported.includes(postId);
  return {
    ...data,
    supportedPostIds: {
      ...data.supportedPostIds,
      [profileId]: had ? supported.filter((id) => id !== postId) : [...supported, postId],
    },
    posts: data.posts.map((post) =>
      post.id === postId ? { ...post, supports: Math.max(0, post.supports + (had ? -1 : 1)) } : post,
    ),
  };
}

/** Hides everything they wrote and blocks the community page. */
export function suspendAuthor(data: AppData, author: Author): AppData {
  const key = suspensionKey(author);
  return {
    ...data,
    communitySuspensions: { ...data.communitySuspensions, [key]: author.displayName },
    posts: data.posts.map((post) => ({
      ...post,
      removed: post.removed || isBy(post, key),
      comments: post.comments.map((comment) => ({ ...comment, removed: comment.removed || isBy(comment, key) })),
    })),
  };
}

/** Lets them back. What was hidden stays hidden. */
export const liftSuspension = (data: AppData, key: string): AppData => ({
  ...data,
  communitySuspensions: Object.fromEntries(Object.entries(data.communitySuspensions).filter(([id]) => id !== key)),
});
