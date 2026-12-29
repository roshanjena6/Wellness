import { create } from "zustand";
import type { Badge } from "@/domain/types";

type Earned = Pick<Badge, "name" | "icon">;
export const useCelebration = create<{ badge: (Earned & { key: number }) | null }>(() => ({ badge: null }));

let nextKey = 1;

/** Waits a moment, so it comes after the message for the action that earned the badge. */
export function celebrate({ name, icon }: Earned): void {
  setTimeout(() => {
    useCelebration.setState({ badge: { name, icon, key: nextKey++ } });
  }, 250);
}
export function endCelebration(key: number): void {
  useCelebration.setState(({ badge }) => (badge?.key === key ? { badge: null } : {}));
}
