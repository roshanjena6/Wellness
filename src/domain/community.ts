import { newId } from "./id";
import { notifyProfile } from "./notifications";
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
  isReported: boolean;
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
  const publicComment = ({ id, displayName, text, reportReason, profileId: author }: Comment): PublicComment => ({
    id,
    displayName,
    text,
    isYours: author === profileId,
    isReported: reportReason !== null,
  });
  return data.posts
    .filter((post) => !post.removed)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .map((post) => ({
      id: post.id,
      displayName: post.displayName,
      text: post.text,
      isYours: post.profileId === profileId,
      isReported: post.reportReason !== null,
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

/** The two newest posts nobody has reported, for people who haven't joined. */
export const previewPosts = (data: AppData, profileId: Id): PublicPost[] =>
  publicPosts(data, profileId)
    .filter((post) => !post.isReported)
    .slice(0, 2);

/** A post, or one of its comments. */
export interface ContentRef {
  postId: Id;
  commentId: Id | null;
}

/** Null once it, or the post it is on, has been removed. */
export function findContent(data: Pick<AppData, "posts">, { postId, commentId }: ContentRef): Post | Comment | null {
  const post = data.posts.find((item) => item.id === postId && !item.removed);
  if (!post || commentId === null) return post ?? null;
  return post.comments.find((item) => item.id === commentId && !item.removed) ?? null;
}

export const changeContent = (
  data: AppData,
  { postId, commentId }: ContentRef,
  change: Partial<Pick<Post, "text" | "reportReason" | "removed">>,
): AppData => ({
  ...data,
  posts: data.posts.map((post) => {
    if (post.id !== postId) return post;
    if (commentId === null) return { ...post, ...change };
    return { ...post, comments: post.comments.map((item) => (item.id === commentId ? { ...item, ...change } : item)) };
  }),
});

const newContent = (author: Author, text: string) => ({
  id: newId(),
  ...author,
  text: text.trim(),
  reportReason: null,
  removed: false,
});

export const addPost = (data: AppData, author: Author, text: string, now: IsoInstant): AppData => ({
  ...data,
  posts: [...data.posts, { ...newContent(author, text), createdAt: now, supports: 0, comments: [] }],
});

export const addComment = (data: AppData, author: Author, postId: Id, text: string): AppData => ({
  ...data,
  posts: data.posts.map((post) =>
    post.id === postId ? { ...post, comments: [...post.comments, newContent(author, text)] } : post,
  ),
});

/** Tells the author, by display name, that someone else supported or commented on their post. */
export function notifyAuthor(
  data: AppData,
  from: Author,
  postId: Id,
  now: IsoInstant,
  did: "supported" | "commented on",
  about: string,
): AppData {
  const author = data.posts.find((post) => post.id === postId)?.profileId;
  if (!author || author === from.profileId) return data;
  return notifyProfile(data, author, now, {
    category: "community",
    title: `${from.displayName} ${did} your post`,
    body: about.slice(0, 80),
    linkTo: "/community",
  });
}

export interface ReportedItem extends ContentRef {
  displayName: string;
  text: string;
  reason: string;
}

/** Waiting for a moderator, posts first. Like the feed, it holds nothing that leads to an employer. */
export function reportedItems({ posts }: Pick<AppData, "posts">): ReportedItem[] {
  const item = ({ displayName, text, reportReason, removed }: Post | Comment, ref: ContentRef): ReportedItem[] =>
    removed || reportReason === null ? [] : [{ ...ref, displayName, text, reason: reportReason }];
  const shown = posts.filter((post) => !post.removed);
  return [
    ...shown.flatMap((post) => item(post, { postId: post.id, commentId: null })),
    ...shown.flatMap((post) =>
      post.comments.flatMap((comment) => item(comment, { postId: post.id, commentId: comment.id })),
    ),
  ];
}

/** Display names are unique, so moderators never need the key, which can be a profile id. */
export const suspendedNames = ({ communitySuspensions }: Pick<AppData, "communitySuspensions">): string[] =>
  Object.values(communitySuspensions);
export const suspensionKeyOf = (
  { communitySuspensions }: Pick<AppData, "communitySuspensions">,
  displayName: string,
): string | null => Object.entries(communitySuspensions).find(([, name]) => name === displayName)?.[0] ?? null;
