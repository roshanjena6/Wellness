import type { Span } from "@/components/Panel";
import type { Challenge } from "@/domain/types";

export interface Placed {
  challenge: Challenge;
  span: Span;
}

/** A ranking beside a goal, 7 and 5 columns. Then what is left two by two, and a last one alone at full width. */
export function placePanels(challenges: readonly Challenge[]): Placed[] {
  const goals = challenges.filter(({ type }) => type === "goal");
  const rankings = challenges.filter(({ type }) => type !== "goal");
  const pairs = Math.min(goals.length, rankings.length);
  const placed: Placed[] = [];
  for (const [index, ranking] of rankings.slice(0, pairs).entries()) {
    const goal = goals[index];
    if (goal) placed.push({ challenge: ranking, span: 7 }, { challenge: goal, span: 5 });
  }
  const left = [...rankings.slice(pairs), ...goals.slice(pairs)];
  for (const [index, challenge] of left.entries())
    placed.push({ challenge, span: index === left.length - 1 && left.length % 2 === 1 ? 12 : 6 });
  return placed;
}
