import { departmentFigures, departmentsOf } from "./analytics";
import { ownerOf } from "./profiles";
import { refuse, type Result } from "./result";
import { daysBetween, formatDay } from "./time";
import type { AppData, Challenge, EmployeeProfile, Id, Person, WellnessDay } from "./types";

export type ChallengeState = "upcoming" | "running" | "ended";

export const challengeState = ({ startDay, endDay }: Challenge, today: WellnessDay): ChallengeState =>
  today < startDay ? "upcoming" : today > endDay ? "ended" : "running";

export function challengeStateText(challenge: Challenge, today: WellnessDay): string {
  const state = challengeState(challenge, today);
  return state === "upcoming" ? `Starts ${formatDay(challenge.startDay)}` : state === "running" ? "Running" : "Ended";
}

/** Published, and for everyone or this company. */
export const isOpenTo = (challenge: Challenge, companyId: Id): boolean =>
  challenge.published && (challenge.scope === "all" || challenge.scope === companyId);

export const checkCanJoin = (challenge: Challenge | undefined, companyId: Id, today: WellnessDay): Result =>
  challenge && isOpenTo(challenge, companyId) && challengeState(challenge, today) !== "ended"
    ? { ok: true }
    : refuse("That challenge isn’t open to you");

type Logs = Pick<EmployeeProfile, "workoutLog" | "foodLog">;
const daysIn = (entries: readonly { wellnessDay: WellnessDay }[], { startDay, endDay }: Challenge) =>
  entries.map((entry) => entry.wellnessDay).filter((day) => day >= startDay && day <= endDay);

/** 10 for each day with a workout and 2 for each with food. More entries on a day add nothing. */
export function pointsFor(logs: Logs, challenge: Challenge): number {
  const workoutDays = challenge.counts === "food" ? 0 : new Set(daysIn(logs.workoutLog, challenge)).size;
  const foodDays = challenge.counts === "workout" ? 0 : new Set(daysIn(logs.foodLog, challenge)).size;
  return workoutDays * 10 + foodDays * 2;
}

/** For goal challenges: days that count. A day with both a workout and food counts once. */
export const countedDays = (logs: Logs, challenge: Challenge): number =>
  new Set([
    ...(challenge.counts === "food" ? [] : daysIn(logs.workoutLog, challenge)),
    ...(challenge.counts === "workout" ? [] : daysIn(logs.foodLog, challenge)),
  ]).size;

export const isGoalFinished = (profile: EmployeeProfile, challenge: Challenge): boolean =>
  challenge.type === "goal" &&
  challenge.goalDays !== null &&
  profile.joinedChallengeIds.includes(challenge.id) &&
  countedDays(profile, challenge) >= challenge.goalDays;

export interface RankingRow {
  name: string;
  points: number;
  isYours: boolean;
}
export interface Ranking {
  /** The first 12. */
  rows: RankingRow[];
  /** Your place in the full list, from 1. Null when you aren't in it. */
  place: number | null;
  /** How many are in the full list. */
  total: number;
  /** True when some of the numbers are samples, so the page shows the "sample" note. */
  hasSamples: boolean;
}
const SHOWN = 12;
const SAMPLE_OPPONENTS = { challengeId: "c1", points: { Kelpie: 128, Tidewater: 104, Wattle: 76, Bluegum22: 24 } };
const SAMPLE_TEAMS = { challengeId: "c2", points: [620, 565, 390], others: 100 };

interface Joiner {
  profileId: Id;
  profile: EmployeeProfile;
  companyId: Id;
  person: Person | null;
}
const joinersOf = (data: AppData, challenge: Challenge): Joiner[] =>
  Object.entries(data.profiles).flatMap(([profileId, profile]) => {
    const owner = profile.joinedChallengeIds.includes(challenge.id) ? ownerOf(data, profileId) : null;
    return owner && (!owner.person || owner.person.status === "Active") ? [{ profileId, profile, ...owner }] : [];
  });

/** How many joined. Admins see the number and never who. */
export const joinedCount = (data: AppData, challenge: Challenge): number => joinersOf(data, challenge).length;

/** Never holds a profile id, employer or real name: only what the leaderboard shows. */
export function rankingFor(
  data: AppData,
  challenge: Challenge,
  viewer: { profileId: Id | null; companyId: Id },
  reportMonth: number,
): Ranking {
  const joiners = joinersOf(data, challenge);
  let rows: RankingRow[] = [];
  let hasSamples = false;
  if (challenge.type === "points") {
    rows = joiners
      .filter(({ profile }) => profile.showOnLeaderboards)
      .map(({ profileId, profile }) => ({
        name: profile.alias || "New member",
        points: pointsFor(profile, challenge),
        isYours: profileId === viewer.profileId,
      }));
    if (challenge.id === SAMPLE_OPPONENTS.challengeId) {
      hasSamples = true;
      for (const [name, points] of Object.entries(SAMPLE_OPPONENTS.points)) rows.push({ name, points, isYours: false });
    }
  } else if (challenge.type === "team") {
    const company = data.companies.find((item) => item.id === viewer.companyId);
    if (company) {
      hasSamples = challenge.id === SAMPLE_TEAMS.challengeId;
      const colleagues = joiners.filter((joiner) => joiner.companyId === company.id);
      rows = departmentsOf(data, company)
        .filter((name) => name !== "" && departmentFigures(data, company, name, reportMonth).people >= company.minGroupSize)
        .map((name, index) => {
          const members = colleagues.filter((joiner) => joiner.person?.department === name);
          const isSample = hasSamples && company.sampleDepartments.some((department) => department.name === name);
          return {
            name,
            points: members.reduce(
              (sum, { profile }) => sum + pointsFor(profile, challenge),
              isSample ? (SAMPLE_TEAMS.points[index] ?? SAMPLE_TEAMS.others) : 0,
            ),
            isYours: members.some((joiner) => joiner.profileId === viewer.profileId),
          };
        });
    }
  } else if (challenge.type === "company") {
    rows = data.companies.flatMap((company) => {
      const scores = joiners
        .filter((joiner) => joiner.companyId === company.id)
        .map(({ profile }) => pointsFor(profile, challenge));
      if (!scores.length) return [];
      const points = Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
      return [{ name: company.name, points, isYours: company.id === viewer.companyId }];
    });
  }
  rows.sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
  const index = rows.findIndex((row) => row.isYours);
  return { rows: rows.slice(0, SHOWN), place: index < 0 ? null : index + 1, total: rows.length, hasSamples };
}

/** The running points challenges open to this company. */
export const runningPointsChallenges = (
  data: Pick<AppData, "challenges">,
  companyId: Id,
  today: WellnessDay,
): Challenge[] =>
  data.challenges.filter(
    (challenge) =>
      challenge.type === "points" && isOpenTo(challenge, companyId) && challengeState(challenge, today) === "running",
  );

/** Today's challenge: the first running points challenge they joined. */
export const mainChallenge = (
  data: Pick<AppData, "challenges">,
  profile: EmployeeProfile,
  companyId: Id,
  today: WellnessDay,
): Challenge | null =>
  runningPointsChallenges(data, companyId, today).find((challenge) =>
    profile.joinedChallengeIds.includes(challenge.id),
  ) ?? null;

export function checkChallenge(
  input: Pick<Challenge, "title" | "type" | "startDay" | "endDay" | "goalDays">,
  canCompareCompanies: boolean,
): Result {
  if (!input.title.trim()) return refuse("Add a title", undefined, "title");
  if (!input.startDay || !input.endDay || input.endDay < input.startDay)
    return refuse("The end date needs to be on or after the start", undefined, "endDay");
  const length = daysBetween(input.startDay, input.endDay) + 1;
  if (input.type === "goal" && !(input.goalDays !== null && input.goalDays >= 1 && input.goalDays <= length))
    return refuse("The goal can’t be more days than the challenge runs", undefined, "goalDays");
  if (input.type === "company" && !canCompareCompanies)
    return refuse("Your account doesn’t have permission to do that", "Not allowed");
  return { ok: true };
}
