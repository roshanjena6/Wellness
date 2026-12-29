import { DAY } from "./time";

const HIDDEN_DAYS = 30;

/** Never before the second visit. Closing it hides it on Today for 30 days, and not in Your account. */
export function showsInstallCard(
  { visits, closedAt }: { visits: number; closedAt: string | null },
  place: "today" | "account",
  now: number,
): boolean {
  if (visits < 2) return false;
  return place === "account" || closedAt === null || now - Date.parse(closedAt) >= HIDDEN_DAYS * DAY;
}

export const isAndroid = (userAgent: string): boolean => userAgent.includes("Android");

/** iPads say they are Macs, but no Mac has a touch screen. */
export const isAppleMobile = (userAgent: string, touchPoints: number): boolean =>
  /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1);
