import { describe, expect, it } from "vitest";
import { challengeIn, profileIn, seed, withCompany, withPerson, withProfile, workout } from "@/test/fixtures";
import { LAST_MONTH } from "./analytics";
import {
  challengeState,
  challengeStateText,
  checkCanJoin,
  checkChallenge,
  countedDays,
  isGoalFinished,
  mainChallenge,
  pointsFor,
  rankingFor,
} from "./challenges";

const data = seed();
const december = challengeIn(data, "c1");
const goal = challengeIn(data, "c3");
const jordan = { profileId: "profile-a", companyId: "a" };
const ranking = (id: string, from = data, viewer = jordan) =>
  rankingFor(from, challengeIn(from, id), viewer, LAST_MONTH);
const pairs = (id: string, from = data) => ranking(id, from).rows.map((row) => [row.name, row.points]);

it("ranks December movement as the document says", () => {
  expect(pairs("c1")).toEqual([
    ["Kelpie", 128],
    ["Tidewater", 104],
    ["Night Heron", 94],
    ["Red Dust", 88],
    ["Wattle", 76],
    ["Wandoo", 62],
    ["Pelican", 50],
    ["Bluegum22", 24],
  ]);
  expect(ranking("c1")).toMatchObject({ place: 3, hasSamples: true });
});

describe("points", () => {
  const base = { workoutLog: [], foodLog: [] };
  it("counts each day once, inside the dates", () => {
    const log = [workout(), workout({ id: "x" }), workout({ wellnessDay: "2026-11-30" })];
    expect(pointsFor({ ...base, workoutLog: log }, december)).toBe(10);
  });
  it("follows what counts", () => {
    const profile = profileIn(data, "profile-a");
    const workouts = pointsFor(profile, { ...december, counts: "workout" });
    const food = pointsFor(profile, { ...december, counts: "food" });
    expect(workouts + food).toBe(94);
    expect(workouts % 10).toBe(0);
  });
});

describe("leaderboards", () => {
  it("leaves out people who hide, left or were deactivated", () => {
    const names = (from: typeof data) => pairs("c1", from).map(([name]) => name);
    expect(names(withProfile(data, "profile-b", { showOnLeaderboards: false }))).not.toContain("Wandoo");
    expect(names(withProfile(data, "profile-b", { joinedChallengeIds: [] }))).not.toContain("Wandoo");
    expect(names(withPerson(data, "tess", { status: "Deactivated" }))).not.toContain("Wandoo");
  });
  it("sorts ties by name and shows 12, with your place in the full list", () => {
    let many = data;
    for (let index = 0; index < 10; index++) {
      const id = `extra-${index}`;
      const profile = { ...profileIn(data, "profile-c"), id, alias: `Tie ${index}` };
      many = {
        ...many,
        profiles: { ...many.profiles, [id]: profile },
        people: [...many.people, { ...many.people[2], id, profileId: id } as (typeof many.people)[number]],
      };
    }
    const result = rankingFor(many, december, { profileId: "profile-d", companyId: "d" }, LAST_MONTH);
    expect(result.rows).toHaveLength(12);
    expect(result.rows[3]?.name).toBe("Red Dust");
    expect(result.rows[4]?.name).toBe("Tie 0");
    expect(result.place).toBe(17);
    expect(result.total).toBeGreaterThan(17);
  });
  it("never carries ids, employers or real names", () => {
    expect(Object.keys(ranking("c1").rows[0] ?? {}).sort()).toEqual(["isYours", "name", "points"]);
  });
});

describe("team tally", () => {
  it("starts from the samples and hides small departments", () => {
    expect(pairs("c2", withProfile(data, "profile-a", { joinedChallengeIds: [] }))).toEqual([
      ["Warehouse", 620],
      ["Linehaul", 565],
      ["Maintenance", 390],
    ]);
  });
  it("adds joined people to their department", () => {
    const joined = withProfile(data, "profile-a", { joinedChallengeIds: ["c2"] });
    expect(ranking("c2", joined).rows[0]).toEqual({ name: "Warehouse", points: 714, isYours: true });
  });
  it("follows the minimum group size", () => {
    expect(pairs("c2", withCompany(data, "a", { minGroupSize: 25 })).map(([name]) => name)).toEqual([
      "Warehouse",
      "Linehaul",
    ]);
  });
});

it("averages points by company", () => {
  expect(pairs("c4")).toEqual([
    ["Red Gum Logistics", 94],
    ["Ironbark Mining Services", 88],
    ["Harbourline Health", 62],
    ["Pelican Bay Foods", 50],
  ]);
});

describe("states", () => {
  it.each([
    ["2026-11-30", "upcoming", "Starts Tue 1 Dec"],
    ["2026-12-01", "running", "Running"],
    ["2026-12-31", "running", "Running"],
    ["2027-01-01", "ended", "Ended"],
  ])("on %s is %s", (today, state, text) => {
    expect(challengeState(december, today)).toBe(state);
    expect(challengeStateText(december, today)).toBe(text);
  });
  it("lets people join until it ends, if it is open to them", () => {
    const own = { ...december, scope: "a" };
    expect(checkCanJoin(own, "a", "2026-11-01").ok).toBe(true);
    expect(checkCanJoin(own, "b", "2026-12-05").ok).toBe(false);
    expect(checkCanJoin(december, "a", "2027-01-01").ok).toBe(false);
    expect(checkCanJoin({ ...december, published: false }, "a", "2026-12-05").ok).toBe(false);
    expect(checkCanJoin(undefined, "a", "2026-12-05").ok).toBe(false);
  });
});

describe("goals", () => {
  it("finishes once enough days count", () => {
    const profile = profileIn(data, "profile-a");
    expect(countedDays(profile, goal)).toBeGreaterThanOrEqual(5);
    expect(isGoalFinished(profile, goal)).toBe(false);
    expect(isGoalFinished({ ...profile, joinedChallengeIds: ["c3"] }, goal)).toBe(true);
  });
  it("counts a day with both kinds once", () => {
    const food = profileIn(data, "profile-a").foodLog.filter((entry) => entry.wellnessDay === "2026-12-28");
    expect(countedDays({ workoutLog: [workout()], foodLog: food }, { ...goal, counts: "both" })).toBe(1);
  });
});

it("picks the first running points challenge they joined", () => {
  const profile = profileIn(data, "profile-a");
  expect(mainChallenge(data, profile, "a", "2026-12-28")?.id).toBe("c1");
  expect(mainChallenge(data, { ...profile, joinedChallengeIds: ["c4"] }, "a", "2026-12-28")).toBeNull();
  expect(mainChallenge(data, profile, "a", "2027-01-01")).toBeNull();
});

it("checks the form", () => {
  const form = { title: "Reset", type: "goal", startDay: "2026-12-01", endDay: "2026-12-03", goalDays: 3 } as const;
  expect(checkChallenge(form, false).ok).toBe(true);
  expect(checkChallenge({ ...form, title: " " }, false)).toMatchObject({ message: "Add a title" });
  expect(checkChallenge({ ...form, endDay: "2026-11-30" }, false)).toMatchObject({
    message: "The end date needs to be on or after the start",
  });
  for (const goalDays of [4, 0, null])
    expect(checkChallenge({ ...form, goalDays }, false)).toMatchObject({
      message: "The goal can’t be more days than the challenge runs",
    });
  expect(checkChallenge({ ...form, type: "company" }, false).ok).toBe(false);
  expect(checkChallenge({ ...form, type: "company" }, true).ok).toBe(true);
});
