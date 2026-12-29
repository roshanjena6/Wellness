import { getNow } from "@/data/stores/clockStore";
import { getData } from "@/data/stores/dataStore";
import { notifyEmployees } from "@/domain/broadcast";
import { challengeState, checkChallenge } from "@/domain/challenges";
import { newId } from "@/domain/id";
import { refuse, type Result } from "@/domain/result";
import { dayIn, isDay, zoneFor } from "@/domain/time";
import type { Challenge, Id } from "@/domain/types";
import { changeAndRecord, publisher } from "../admin";

export type ChallengeInput = Pick<
  Challenge,
  "title" | "description" | "type" | "counts" | "startDay" | "endDay" | "goalDays"
>;
const admin = () => publisher("manageChallenges");

function findOwn(id: Id) {
  const can = admin();
  if (!can.ok) return can;
  const challenge = getData().challenges.find((item) => item.id === id && item.scope === can.scope);
  return challenge ? { ...can, challenge } : refuse("That challenge is no longer there.", "No longer available");
}

/** Adds one when `id` is null, and tells everyone who can join. */
export function saveChallenge(id: Id | null, input: ChallengeInput): Result {
  const can = id === null ? admin() : findOwn(id);
  if (!can.ok) return can;
  const { scope, viewer } = can;
  const title = input.title.trim();
  const description = input.description.trim();
  // A half-typed date reads as an empty one.
  const day = (value: string) => (isDay(value) ? value : "");
  const details = {
    ...input,
    title,
    description,
    startDay: day(input.startDay),
    endDay: day(input.endDay),
    goalDays: input.type === "goal" && Number.isInteger(input.goalDays) ? input.goalDays : null,
  };
  const good = checkChallenge(details, scope === "all");
  if (!good.ok) return good;
  if (id !== null) {
    changeAndRecord(can, scope, `Edited challenge “${title}”`, (data) => ({
      ...data,
      challenges: data.challenges.map((item) => (item.id === id ? { ...item, ...details } : item)),
    }));
    return good;
  }
  const challenge: Challenge = { ...details, id: newId(), scope, published: true };
  const now = getNow();
  const company = getData().companies.find((item) => item.id === viewer.companyId) ?? null;
  const canJoin = challengeState(challenge, dayIn(now, zoneFor(viewer.role, company, null))) !== "ended";
  changeAndRecord(can, scope, `Published challenge “${title}”`, (data) => {
    const added = { ...data, challenges: [challenge, ...data.challenges] };
    return canJoin
      ? notifyEmployees(added, scope, now, {
          category: "challenge",
          title: `New challenge: ${title}`,
          body: description || "Join from the Challenges page.",
          linkTo: "/challenges",
        })
      : added;
  });
  return good;
}

export function switchPublished(id: Id): Result {
  const found = findOwn(id);
  if (!found.ok) return found;
  const { challenge, scope } = found;
  changeAndRecord(found, scope, `${challenge.published ? "Hid" : "Published"} challenge “${challenge.title}”`, (data) => ({
    ...data,
    challenges: data.challenges.map((item) => (item.id === id ? { ...item, published: !item.published } : item)),
  }));
  return found;
}

export function deleteChallenge(id: Id): Result {
  const found = findOwn(id);
  if (!found.ok) return found;
  changeAndRecord(found, found.scope, `Deleted challenge “${found.challenge.title}”`, (data) => ({
    ...data,
    challenges: data.challenges.filter((item) => item.id !== id),
  }));
  return found;
}
