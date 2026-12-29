import { minutesOf } from "./time";
import type { ClockTime } from "./types";

/** How far through the wellness day a time is, from 0 to 100. */
export const percentOfDay = (minuteOfDay: number, dayStart: ClockTime): number =>
  ((minuteOfDay - minutesOf(dayStart) + 1440) % 1440) / 14.4;

export interface StripBlock {
  left: number;
  width: number;
}

/** Where a stretch of time sits on the 24-hour strip. It is in two parts when it crosses the start of the day. */
export function stripBlocks(from: ClockTime, until: ClockTime, dayStart: ClockTime): StripBlock[] {
  const start = percentOfDay(minutesOf(from), dayStart);
  const end = percentOfDay(minutesOf(until), dayStart);
  if (end > start) return [{ left: start, width: end - start }];
  return [
    { left: start, width: 100 - start },
    { left: 0, width: end },
  ].filter((block) => block.width > 0);
}
