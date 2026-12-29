import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { startStores } from "@/data/stores";
import { getData, updateData } from "@/data/stores/dataStore";
import { closeSession, openSession } from "@/data/stores/sessionStore";
import type { Challenge, Role } from "@/domain/types";
import { challengeIn, personIn, profileIn, seed } from "@/test/fixtures";
import { setEnergyUnit } from "../today/service";
import { placePanels } from "./panelOrder";
import { joinChallenge, leaveChallenge, showOnLeaderboards } from "./service";

const mine = () => profileIn(getData(), "profile-a");
const signInAs = (id: string, role: Role) => {
  openSession(personIn(getData(), id), role);
};
const change = (id: string, next: Partial<Challenge>) => {
  updateData((data) => ({
    ...data,
    challenges: data.challenges.map((item) => (item.id === id ? { ...item, ...next } : item)),
  }));
};
let stop: () => void;

beforeEach(async () => {
  localStorage.clear();
  stop = await startStores();
  signInAs("jordan", "employee");
});
afterEach(() => {
  closeSession();
  stop();
});

describe("joining and leaving", () => {
  it("joins once and leaves again", () => {
    expect(joinChallenge("c3").ok).toBe(true);
    expect(joinChallenge("c3").ok).toBe(true);
    expect(mine().joinedChallengeIds).toEqual(["c1", "c4", "c3"]);
    expect(leaveChallenge("c1").ok).toBe(true);
    expect(mine().joinedChallengeIds).toEqual(["c4", "c3"]);
  });
  it.each<[string, Partial<Challenge>]>([
    ["ended", { endDay: "2026-12-27" }],
    ["hidden", { published: false }],
    ["another company’s", { scope: "b" }],
  ])("refuses a challenge that is %s", (_, next) => {
    change("c3", next);
    expect(joinChallenge("c3")).toMatchObject({ ok: false, message: "That challenge isn’t open to you" });
    expect(mine().joinedChallengeIds).not.toContain("c3");
  });
  it("lets people join before the start, and nobody leave after the end", () => {
    change("c3", { startDay: "2026-12-30" });
    expect(joinChallenge("c3").ok).toBe(true);
    change("c1", { endDay: "2026-12-27" });
    expect(leaveChallenge("c1").ok).toBe(false);
    expect(mine().joinedChallengeIds).toContain("c1");
  });
});

it("changes the leaderboard choice and energy unit", () => {
  expect(showOnLeaderboards(false).ok).toBe(true);
  expect(setEnergyUnit("kJ").ok).toBe(true);
  expect(mine()).toMatchObject({ showOnLeaderboards: false, energyUnit: "kJ" });
});

it("refuses every other role", () => {
  signInAs("rev", "company");
  const before = getData();
  for (const result of [joinChallenge("c3"), leaveChallenge("c1"), showOnLeaderboards(false), setEnergyUnit("kJ")])
    expect(result).toMatchObject({ ok: false, title: "Not allowed" });
  expect(getData()).toBe(before);
});

describe("where the panels go", () => {
  const ranking = challengeIn(seed(), "c1");
  const goal = challengeIn(seed(), "c3");
  const spans = (...list: Challenge[]) => placePanels(list).map(({ challenge, span }) => [challenge.type, span]);
  it("pairs a ranking with a goal, then the rest two by two", () => {
    expect(spans(ranking, ranking, ranking, goal)).toEqual([
      ["points", 7],
      ["goal", 5],
      ["points", 6],
      ["points", 6],
    ]);
  });
  it("gives a last one the full width", () => {
    expect(spans(goal, goal, ranking)).toEqual([
      ["points", 7],
      ["goal", 5],
      ["goal", 12],
    ]);
    expect(spans()).toEqual([]);
  });
});
