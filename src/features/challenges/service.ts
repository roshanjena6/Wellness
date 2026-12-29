import { getData, updateData } from "@/data/stores/dataStore";
import { getNow } from "@/data/stores/clockStore";
import { challengeState, checkCanJoin } from "@/domain/challenges";
import { changeProfile } from "@/domain/profiles";
import { refuse, type Result } from "@/domain/result";
import { logTimes } from "@/domain/time";
import type { Id } from "@/domain/types";
import { ownProfile } from "../ownProfile";

const find = (id: Id) => getData().challenges.find((challenge) => challenge.id === id);

export function joinChallenge(id: Id): Result {
  const own = ownProfile("joinChallenges");
  if (!own.ok) return own;
  const { wellnessDay } = logTimes(getNow(), own.profile);
  const allowed = checkCanJoin(find(id), own.company.id, wellnessDay);
  if (!allowed.ok || own.profile.joinedChallengeIds.includes(id)) return allowed;
  updateData((data) =>
    changeProfile(data, own.profileId, (profile) => ({
      ...profile,
      joinedChallengeIds: [...profile.joinedChallengeIds, id],
    })),
  );
  return { ok: true };
}

/** A finished challenge keeps its results, so nobody can leave it. */
export function leaveChallenge(id: Id): Result {
  const own = ownProfile("joinChallenges");
  if (!own.ok) return own;
  const challenge = find(id);
  if (challenge && challengeState(challenge, logTimes(getNow(), own.profile).wellnessDay) === "ended")
    return refuse("That challenge has ended");
  updateData((data) =>
    changeProfile(data, own.profileId, (profile) => ({
      ...profile,
      joinedChallengeIds: profile.joinedChallengeIds.filter((joined) => joined !== id),
    })),
  );
  return { ok: true };
}

export function showOnLeaderboards(show: boolean): Result {
  const own = ownProfile("joinChallenges");
  if (!own.ok) return own;
  updateData((data) =>
    changeProfile(data, own.profileId, (profile) => ({ ...profile, showOnLeaderboards: show })),
  );
  return { ok: true };
}
