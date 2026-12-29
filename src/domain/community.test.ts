import { describe, expect, it } from "vitest";
import { profileIn, seed, withProfile } from "@/test/fixtures";
import {
  checkCommentText,
  checkDisplayName,
  checkPostText,
  isSuspended,
  liftSuspension,
  publicPosts,
  suspendAuthor,
  toggleSupport,
} from "./community";
import type { AppData } from "./types";

const data = seed();
const ID = "profile-a";
function withOwnPost(): AppData {
  const [post] = data.posts;
  if (!post) throw new Error("no posts");
  const mine = { ...post, id: "mine", profileId: ID, displayName: "Night Heron", createdAt: "2026-12-28T15:00:00Z" };
  return { ...data, posts: [...data.posts, mine] };
}

describe("display names", () => {
  it.each([
    ["ab", "Choose a display name with at least 3 characters"],
    ["  ab ", "Choose a display name with at least 3 characters"],
    ["x".repeat(25), "Choose a display name with 24 characters or fewer"],
    ["wandoo", "Someone already uses that name. Choose another."],
    ["KELPIE", "Someone already uses that name. Choose another."],
  ])("refuses “%s”", (name, message) => {
    expect(checkDisplayName(data, ID, name)).toMatchObject({ message });
  });
  it("lets people keep their own, and share an empty one", () => {
    expect(checkDisplayName(data, ID, "night heron").ok).toBe(true);
    expect(checkDisplayName(withProfile(data, "profile-b", { alias: "" }), ID, "Owlet").ok).toBe(true);
  });
});

it("limits posts and comments", () => {
  expect(checkPostText("x".repeat(500), true).ok).toBe(true);
  expect(checkPostText("x".repeat(501), true).ok).toBe(false);
  expect(checkPostText(" ", true)).toMatchObject({ message: "Write something first" });
  expect(checkPostText("", false)).toMatchObject({ message: "A post can’t be empty" });
  expect(checkCommentText("x".repeat(300)).ok).toBe(true);
  expect(checkCommentText("x".repeat(301)).ok).toBe(false);
});

describe("what members see", () => {
  it("shows the newest first and nothing that identifies anyone", () => {
    const posts = publicPosts(withOwnPost(), ID);
    expect(posts.map(({ id }) => id)).toEqual(["mine", "x1", "x2", "x3"]);
    expect(posts.map(({ isYours }) => isYours)).toEqual([true, false, false, false]);
    const shown = JSON.stringify(posts);
    for (const hidden of ["profileId", ID, "Jordan", "Red Gum", "Warehouse", "reportReason"])
      expect(shown).not.toContain(hidden);
  });
  it("leaves out removed content", () => {
    const removed = { ...data, posts: data.posts.map((post) => ({ ...post, removed: post.id === "x1" })) };
    expect(publicPosts(removed, ID).map(({ id }) => id)).toEqual(["x2", "x3"]);
  });
});

it("gives one support each, and takes it back", () => {
  const supports = (from: AppData) => publicPosts(from, ID).find(({ id }) => id === "x1");
  const once = toggleSupport(data, ID, "x1");
  expect(supports(once)).toMatchObject({ supports: 13, isSupported: true });
  expect(supports(toggleSupport(once, ID, "x1"))).toMatchObject({ supports: 12, isSupported: false });
  expect(toggleSupport(data, ID, "nothing")).toBe(data);
});

describe("suspension", () => {
  it("hides everything by a member and blocks them", () => {
    const next = suspendAuthor(withOwnPost(), { profileId: ID, displayName: "Night Heron" });
    expect(next.communitySuspensions).toEqual({ [ID]: "Night Heron" });
    expect(isSuspended(next, ID)).toBe(true);
    expect(isSuspended(next, "profile-b")).toBe(false);
    expect(publicPosts(next, "profile-b").map(({ id }) => id)).toEqual(["x1", "x2", "x3"]);
  });
  it("records a sample author by display name, so it can be lifted", () => {
    const next = suspendAuthor(data, { profileId: null, displayName: "Bluegum22" });
    expect(next.communitySuspensions).toEqual({ "name:bluegum22": "Bluegum22" });
    expect(publicPosts(next, ID).map(({ id }) => id)).toEqual(["x1", "x2"]);
    const lifted = liftSuspension(next, "name:bluegum22");
    expect(lifted.communitySuspensions).toEqual({});
    expect(publicPosts(lifted, ID)).toHaveLength(2);
  });
  it("hides comments too", () => {
    const next = suspendAuthor(data, { profileId: null, displayName: "Wattle" });
    expect(publicPosts(next, ID)[0]?.comments).toEqual([]);
    expect(profileIn(next, ID).alias).toBe("Night Heron");
  });
});
