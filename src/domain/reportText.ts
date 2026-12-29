import { changeBetween, monthKeyOf, type EngagementReport, type Period } from "./analytics";
import type { CsvValue } from "./csv";
import { formatDay } from "./time";

/** "Dec", or "Dec 2026" in full. */
export function monthName(month: number, full = false): string {
  const key = monthKeyOf(month);
  const name = formatDay(`${key}-01`).split(" ").at(-1) ?? "";
  return full ? `${name} ${key.slice(0, 4)}` : name;
}

/** Names for the axis, and in full for the tooltip and table. The last month is still going. */
export function monthLabels(from: number, count: number): { labels: string[]; fullLabels: string[] } {
  const months = Array.from({ length: count }, (_, index) => from + index);
  return {
    labels: months.map((month) => monthName(month)),
    fullLabels: months.map((month, index) => `${monthName(month, true)}${index === count - 1 ? " to date" : ""}`),
  };
}

/** The change on a KPI card. Rates compare the rounded figures, so the change agrees with the numbers on screen. */
export function changeText(
  now: number | null,
  before: number | null,
  kind: "rate" | "count",
  period: Period,
): { change: string | null; rest: string } {
  const round = (value: number | null) => (value === null || kind === "count" ? value : Math.round(value));
  const change = changeBetween(round(now), round(before), kind);
  if (change === null) return { change: null, rest: "No full earlier period to compare" };
  const size = Math.abs(Math.round(change));
  if (!size) return { change: null, rest: `Same as the previous ${period} months` };
  const unit = kind === "count" ? "%" : size === 1 ? " point" : " points";
  return { change: `${change > 0 ? "Up" : "Down"} ${size}${unit}`, rest: `on the previous ${period} months` };
}

/** Hidden departments are named, with no figures. */
export const reportTable = (report: EngagementReport): CsvValue[][] => [
  ["month", "people", "activated", "active", "did_a_workout", "in_a_challenge", "community", "documents"],
  ...report.months
    .filter((month) => month !== null)
    .map((month) => [
      monthName(month.month, true),
      month.people,
      month.activated,
      month.active,
      month.workout,
      month.challenge,
      month.community,
      month.documents,
    ]),
  [],
  ["department", "people", "active", "did_a_workout", "in_a_challenge"],
  ...report.departments.map((row) =>
    row.hidden ? [row.name, "Hidden: small group"] : [row.name, row.people, row.active, row.workout, row.challenge],
  ),
];
