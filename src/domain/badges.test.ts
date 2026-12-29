import { describe, expect, it } from "vitest";
import { NOW, profileIn, seed, withProfile, workout } from "@/test/fixtures";
import { awardBadges, badgeProgress, checkBadge, longestStreak } from "./badges";

const data = seed();
const ID = "profile-a";
const days = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    workout({ id: String(index), wellnessDay: `2026-12-${String(index + 1).padStart(2, "0")}` }),
  );
const fresh = withProfile(data, ID, { workoutLog: [], foodLog: [], badgesInitialised: true });

it("finds the longest run of days", () => {
  expect(longestStreak([])).toBe(0);
  expect(longestStreak(["2026-12-31", "2027-01-01", "2026-12-30", "2026-12-30", "2026-12-20"])).toBe(3);
});

describe("awarding", () => {
  it("is quiet the first time", () => {
    const first = awardBadges(data, ID, NOW);
    expect(first.celebrate).toEqual([]);
    expect(Object.keys(profileIn(first.data, ID).badges)).toEqual(["b0", "b2"]);
    expect(first.data.notifications).toEqual({});
    expect(profileIn(first.data, ID).badgesInitialised).toBe(true);
  });
  it("then celebrates and notifies, once", () => {
    const logged = withProfile(fresh, ID, { workoutLog: days(7) });
    const result = awardBadges(logged, ID, NOW);
    expect(result.celebrate.map(({ name }) => name)).toEqual(["First workout", "Seven-day streak"]);
    expect(result.data.notifications[ID]?.[1]).toMatchObject({
      title: "Badge earned: First workout",
      linkTo: "/challenges",
    });
    expect(awardBadges(result.data, ID, NOW)).toEqual({ data: result.data, celebrate: [] });
  });
  it("keeps a badge after the logs are gone", () => {
    const earned = awardBadges(withProfile(fresh, ID, { workoutLog: days(1) }), ID, NOW).data;
    const cleared = withProfile(earned, ID, { workoutLog: [] });
    expect(profileIn(awardBadges(cleared, ID, NOW).data, ID).badges).toHaveProperty("b0");
  });
  it("skips hidden badges", () => {
    const hidden = { ...fresh, badges: fresh.badges.map((badge) => ({ ...badge, visible: false })) };
    expect(awardBadges(withProfile(hidden, ID, { workoutLog: days(1) }), ID, NOW).celebrate).toEqual([]);
  });
});

it("counts posts and finished goals", () => {
  const joined = withProfile(data, ID, { joinedChallengeIds: ["c3"] });
  const [post] = data.posts;
  if (!post) throw new Error("no posts");
  expect(badgeProgress({ ...joined, posts: [{ ...post, profileId: ID }] }, ID)).toMatchObject({ post: 1, goal: 1 });
});

it("checks a new badge", () => {
  expect(checkBadge({ name: "First meal", rule: "food", threshold: 1 }, data.badges).ok).toBe(true);
  expect(checkBadge({ name: "", rule: "food", threshold: 1 }, data.badges)).toMatchObject({
    message: "Add a name and a number",
  });
  expect(checkBadge({ name: "X", rule: "food", threshold: 0 }, data.badges).ok).toBe(false);
  expect(checkBadge({ name: "FIRST WORKOUT", rule: "food", threshold: 1 }, data.badges)).toMatchObject({
    message: "That name is already used",
  });
});
