import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { startStores } from "@/data/stores";
import { getData, updateData } from "@/data/stores/dataStore";
import { closeSession, openSession } from "@/data/stores/sessionStore";
import { publicPosts, reportedItems, suspendedNames } from "@/domain/community";
import type { Role } from "@/domain/types";
import { personIn, profileIn, withCompany, withProfile } from "@/test/fixtures";
import { keepContent, liftSuspension, removeContent, suspendAuthor } from "./moderationService";
import {
  addComment,
  deleteContent,
  editPost,
  joinCommunity,
  publishPost,
  reportContent,
  supportPost,
} from "./service";

const refused = { ok: false, title: "Not allowed" };
const signInAs = (id: string, role: Role = "employee") => {
  openSession(personIn(getData(), id), role);
};
const newest = () => {
  const post = publicPosts(getData(), "profile-a")[0];
  if (!post) throw new Error("No posts");
  return post;
};
const post = (postId: string) => ({ postId, commentId: null });
const inbox = (id: string) => getData().notifications[id] ?? [];
let stop: () => void;

beforeEach(async () => {
  localStorage.clear();
  stop = await startStores();
  signInAs("jordan");
});
afterEach(() => {
  closeSession();
  stop();
});

describe("joining", () => {
  it("checks the name, then saves it", () => {
    expect(joinCommunity("wandoo")).toMatchObject({ ok: false, field: "displayName" });
    expect(joinCommunity(" Owlet ").ok).toBe(true);
    expect(profileIn(getData(), "profile-a")).toMatchObject({ alias: "Owlet", inCommunity: true });
  });
  it("comes before anything else", () => {
    const before = getData();
    for (const result of [publishPost("Hi"), supportPost("x1"), addComment("x1", "Hi"), reportContent(post("x1"))])
      expect(result).toMatchObject(refused);
    expect(getData()).toBe(before);
  });
});

describe("as members", () => {
  beforeEach(() => {
    joinCommunity("Night Heron");
    signInAs("tess");
    joinCommunity("Wandoo");
    signInAs("jordan");
  });

  it("publishes, edits and deletes only their own", () => {
    expect(publishPost("  ")).toMatchObject({ message: "Write something first" });
    expect(publishPost(" Long week ").ok).toBe(true);
    const { id } = newest();
    expect(newest()).toMatchObject({ displayName: "Night Heron", text: "Long week", isYours: true });
    expect(editPost(id, "")).toMatchObject({ message: "A post can’t be empty" });
    expect(editPost(id, "Short week").ok).toBe(true);

    signInAs("tess");
    expect(editPost(id, "Mine now")).toMatchObject(refused);
    expect(deleteContent(post(id))).toMatchObject(refused);
    expect(newest().text).toBe("Short week");

    signInAs("jordan");
    expect(reportContent(post(id))).toMatchObject(refused);
    expect(deleteContent(post(id)).ok).toBe(true);
    expect(newest().id).toBe("x1");
    expect(editPost(id, "Back")).toMatchObject({ ok: false, title: "No longer available" });
  });

  it("tells the author about support and comments from others, by display name only", () => {
    // Outside quiet hours, 1:20 am.
    publishPost("Long week");
    const { id } = newest();
    supportPost(id);
    addComment(id, "Mine");
    expect(inbox("profile-a")).toEqual([]);

    signInAs("tess");
    supportPost(id);
    supportPost(id);
    addComment(id, "Hang in there");
    const messages = inbox("profile-a");
    expect(messages.map(({ title, body, linkTo }) => [title, body, linkTo])).toEqual([
      ["Wandoo commented on your post", "Hang in there", "/community"],
      ["Wandoo supported your post", "Long week", "/community"],
    ]);
    for (const hidden of ["Tess", "Nursing", "profile-b"]) expect(JSON.stringify(messages)).not.toContain(hidden);
    expect(newest()).toMatchObject({ supports: 1 });
  });

  it("sends nothing when community replies are off", () => {
    publishPost("Long week");
    updateData((data) =>
      withProfile(data, "profile-a", {
        preferences: { ...profileIn(data, "profile-a").preferences, community: false },
      }),
    );
    signInAs("tess");
    supportPost(newest().id);
    expect(inbox("profile-a")).toEqual([]);
  });

  it("deletes only their own comments", () => {
    expect(deleteContent({ postId: "x1", commentId: "x1-c0" })).toMatchObject(refused);
    addComment("x1", "Rice and egg");
    const mine = newest().comments.find((comment) => comment.isYours);
    if (!mine) throw new Error("No comment");
    expect(deleteContent({ postId: "x1", commentId: mine.id }).ok).toBe(true);
    expect(newest().comments).toHaveLength(1);
  });

  it("keeps the first reason when something is reported again", () => {
    expect(reportContent(post("x3")).ok).toBe(true);
    expect(reportContent({ postId: "x1", commentId: "x1-c0" }).ok).toBe(true);
    expect(reportedItems(getData()).map(({ displayName, reason }) => [displayName, reason])).toEqual([
      ["Bluegum22", "Advertising"],
      ["Wattle", "Reported by a member"],
    ]);
  });

  it("lets a moderator suspend someone, which blocks everything until it is lifted", () => {
    publishPost("Buy my stuff");
    const { id } = newest();
    signInAs("tess");
    reportContent(post(id));
    signInAs("lin", "super");
    for (const hidden of ["profileId", "profile-a", "Jordan", "Red Gum"])
      expect(JSON.stringify(reportedItems(getData()))).not.toContain(hidden);
    expect(suspendAuthor(post(id)).ok).toBe(true);
    expect(suspendedNames(getData())).toEqual(["Night Heron"]);
    expect(getData().audit[0]).toMatchObject({
      actor: "Platform admin",
      companyId: null,
      action: "Suspended Night Heron from the community",
    });

    signInAs("jordan");
    for (const result of [joinCommunity("Owlet"), publishPost("Hi"), supportPost("x1"), addComment("x1", "Hi")])
      expect(result).toMatchObject(refused);

    signInAs("lin", "super");
    expect(liftSuspension("Night Heron").ok).toBe(true);
    signInAs("jordan");
    expect(newest().id).toBe("x1");
    expect(publishPost("Hello again").ok).toBe(true);
  });
});

describe("moderating", () => {
  it("removes, or keeps and clears the report, once", () => {
    signInAs("lin", "super");
    expect(removeContent(post("x1"))).toMatchObject({ ok: false, title: "No longer available" });
    expect(keepContent(post("x3")).ok).toBe(true);
    expect(getData().audit[0]?.action).toBe("Kept content by Bluegum22");
    expect(removeContent(post("x3")).ok).toBe(false);
    expect(publicPosts(getData(), "profile-a").map(({ id }) => id)).toContain("x3");
  });
  it("removes a comment and leaves its post", () => {
    const target = { postId: "x1", commentId: "x1-c0" };
    joinCommunity("Night Heron");
    reportContent(target);
    signInAs("lin", "super");
    expect(removeContent(target).ok).toBe(true);
    expect(newest()).toMatchObject({ id: "x1", comments: [] });
  });
});

describe("permission", () => {
  it.each(["company", "coach", "super"] as const)("keeps the %s role out of the community", (role) => {
    signInAs("rev", role);
    const before = getData();
    for (const result of [joinCommunity("Owlet"), publishPost("Hi"), supportPost("x1"), deleteContent(post("x1"))])
      expect(result).toMatchObject(refused);
    expect(getData()).toBe(before);
  });
  it.each(["employee", "company", "coach"] as const)("keeps the %s role out of moderation", (role) => {
    signInAs("rev", role);
    const before = getData();
    for (const result of [
      removeContent(post("x3")),
      keepContent(post("x3")),
      suspendAuthor(post("x3")),
      liftSuspension("Bluegum22"),
    ])
      expect(result).toMatchObject(refused);
    expect(getData()).toBe(before);
  });
  it("stops while the company is suspended, or signed out", () => {
    joinCommunity("Night Heron");
    updateData((data) => withCompany(data, "a", { status: "suspended" }));
    expect(publishPost("Hi")).toMatchObject(refused);
    closeSession();
    expect(publishPost("Hi")).toMatchObject(refused);
  });
});
