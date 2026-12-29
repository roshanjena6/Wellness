import { isGoalFinished } from "./challenges";
import { notifyProfile } from "./notifications";
import { changeProfile } from "./profiles";
import { refuse, type Result } from "./result";
import { daysBetween } from "./time";
import type { AppData, Badge, Id, IsoInstant, WellnessDay } from "./types";

export function longestStreak(days: Iterable<WellnessDay>): number {
  let best = 0;
  let run = 0;
  let previous: WellnessDay | null = null;
  for (const day of [...new Set(days)].sort()) {
    run = previous !== null && daysBetween(previous, day) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return best;
}

export function badgeProgress(data: AppData, profileId: Id): Record<Badge["rule"], number> {
  const profile = data.profiles[profileId];
  if (!profile) return { workout: 0, streak: 0, food: 0, post: 0, goal: 0 };
  const workoutDays = new Set(profile.workoutLog.map((entry) => entry.wellnessDay));
  return {
    workout: workoutDays.size,
    streak: longestStreak(workoutDays),
    food: new Set(profile.foodLog.map((entry) => entry.wellnessDay)).size,
    post: data.posts.filter((post) => post.profileId === profileId).length,
    goal: data.challenges.filter((challenge) => isGoalFinished(profile, challenge)).length,
  };
}

/**
 * Gives every badge that is now earned. Badges are given once and kept.
 * The first check is quiet: `celebrate` stays empty and nothing is sent.
 */
export function awardBadges(data: AppData, profileId: Id, now: IsoInstant): { data: AppData; celebrate: Badge[] } {
  const profile = data.profiles[profileId];
  if (!profile) return { data, celebrate: [] };
  const progress = badgeProgress(data, profileId);
  const earned = data.badges.filter(
    (badge) => badge.visible && !profile.badges[badge.id] && progress[badge.rule] >= badge.threshold,
  );
  if (!earned.length && profile.badgesInitialised) return { data, celebrate: [] };
  let next = changeProfile(data, profileId, (current) => ({
    ...current,
    badgesInitialised: true,
    badges: { ...current.badges, ...Object.fromEntries(earned.map((badge) => [badge.id, now])) },
  }));
  if (!profile.badgesInitialised) return { data: next, celebrate: [] };
  for (const badge of earned)
    next = notifyProfile(next, profileId, now, {
      category: "badge",
      title: `Badge earned: ${badge.name}`,
      body: `${badge.description}.`,
      linkTo: "/challenges",
    });
  return { data: next, celebrate: earned };
}

type NewBadge = Pick<Badge, "name" | "rule" | "threshold">;
export function checkBadge({ name, threshold }: NewBadge, badges: readonly Badge[]): Result {
  if (!name.trim() || !Number.isInteger(threshold) || threshold < 1)
    return refuse("Add a name and a number", undefined, name.trim() ? "threshold" : "name");
  if (badges.some((badge) => badge.name.toLowerCase() === name.trim().toLowerCase()))
    return refuse("That name is already used", undefined, "name");
  return { ok: true };
}
