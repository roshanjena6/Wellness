import { isOpenTo } from "./challenges";
import type { AppData, AppNotification, EmployeeProfile, Id } from "./types";

const only = (ids: readonly Id[], known: readonly { id: Id }[]): Id[] => {
  const found = new Set(known.map((item) => item.id));
  return ids.filter((id) => found.has(id));
};
/** A path inside the app. Anything else in a file could lead somewhere else. */
const isInside = (link: string) => /^\/(?![/\\])/.test(link);

/**
 * Puts an exported profile in place of the person's own one. The name and everything about the community stay
 * as they are here, because a file can't undo a suspension or take another person's display name.
 * It drops links to programs, challenges, plans, documents and badges that this device doesn't have.
 */
export function replaceOwnData(
  data: AppData,
  profileId: Id,
  companyId: Id,
  imported: EmployeeProfile,
  notifications: readonly AppNotification[],
): AppData {
  const own = data.profiles[profileId];
  if (!own) return data;
  const openChallenges = data.challenges.filter((challenge) => isOpenTo(challenge, companyId));
  const badges = new Set(data.badges.map((badge) => badge.id));
  const profile: EmployeeProfile = {
    ...imported,
    id: own.id,
    name: own.name,
    alias: own.alias,
    inCommunity: own.inCommunity,
    showOnLeaderboards: own.showOnLeaderboards,
    programId: data.programs.some((program) => program.id === imported.programId) ? imported.programId : null,
    favouritePlanIds: only(imported.favouritePlanIds, [...data.mealPlans, ...imported.mealPlans]),
    joinedChallengeIds: only(imported.joinedChallengeIds, openChallenges),
    openedDocumentIds: only(imported.openedDocumentIds, data.documents),
    badges: Object.fromEntries(Object.entries(imported.badges).filter(([id]) => badges.has(id))),
  };
  return {
    ...data,
    profiles: { ...data.profiles, [profileId]: profile },
    notifications: {
      ...data.notifications,
      [profileId]: notifications.map((item) => ({
        ...item,
        linkTo: item.linkTo !== null && isInside(item.linkTo) ? item.linkTo : null,
      })),
    },
  };
}

export interface DataChange {
  label: string;
  now: number;
  next: number;
}
/** What an import will change, for the person to check first. */
export function changesBetween(now: EmployeeProfile, next: EmployeeProfile): DataChange[] {
  const count = (label: string, of: (profile: EmployeeProfile) => number): DataChange => ({
    label,
    now: of(now),
    next: of(next),
  });
  return [
    count("Foods logged", ({ foodLog }) => foodLog.length),
    count("Workouts logged", ({ workoutLog }) => workoutLog.length),
    count("Your own foods", ({ customFoods }) => customFoods.length),
    count("Your meal plans", ({ mealPlans }) => mealPlans.length),
    count("Challenges joined", ({ joinedChallengeIds }) => joinedChallengeIds.length),
    count("Badges", ({ badges }) => Object.keys(badges).length),
  ];
}

/** "3.4 MB". One decimal place is plenty for a guide. */
export const formatBytes = (bytes: number): string =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
