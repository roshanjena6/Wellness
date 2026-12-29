import { describe, expect, it } from "vitest";
import {
  addDays,
  addHours,
  daysBefore,
  daysBetween,
  formatClock,
  formatDate,
  formatDay,
  formatMinutes,
  isWithin,
  logTimes,
  nextTimeAt,
  toInstant,
  toLocalTime,
  weekdayOf,
  wellnessDayOf,
  zoneFor,
} from "./time";

const start = "2026-12-28T15:20:00Z";

describe("time zones", () => {
  it.each([
    ["Brisbane", "1:20 am", "Tuesday 29 Dec"],
    ["Sydney", "2:20 am", "Tuesday 29 Dec"],
    ["Perth", "11:20 pm", "Monday 28 Dec"],
  ] as const)("shows %s time with daylight saving", (zone, clock, date) => {
    const local = toLocalTime(start, zone);
    expect(formatMinutes(local.minuteOfDay)).toBe(clock);
    expect(formatDate(local)).toBe(date);
  });
});

describe("wellness day", () => {
  it("belongs to the date on which the day started", () => {
    expect(wellnessDayOf(toLocalTime(start, "Brisbane"), "15:00")).toBe("2026-12-28");
    expect(weekdayOf("2026-12-28")).toBe("Monday");
  });
  it("rolls over exactly at the day start", () => {
    expect(wellnessDayOf(toLocalTime("2026-12-29T04:59:00Z", "Brisbane"), "15:00")).toBe("2026-12-28");
    expect(wellnessDayOf(toLocalTime("2026-12-29T05:00:00Z", "Brisbane"), "15:00")).toBe("2026-12-29");
  });
});

it("formats clock times", () => {
  expect(formatClock("00:05")).toBe("12:05 am");
  expect(formatClock("12:00")).toBe("12:00 pm");
  expect(formatDate(toLocalTime(start, "Brisbane"), true)).toBe("Tue 29 Dec");
  expect(addHours(start, 6)).toBe("2026-12-28T21:20:00.000Z");
});

describe("changing a local time back to an instant", () => {
  it("is right on both sides of daylight saving", () => {
    const reading = (iso: string) => Date.parse(`${iso}Z`);
    expect(toInstant(reading("2026-12-29T02:20:00"), "Sydney")).toBe("2026-12-28T15:20:00.000Z");
    expect(toInstant(reading("2026-07-01T02:20:00"), "Sydney")).toBe("2026-06-30T16:20:00.000Z");
  });
  it("keeps the time of day when going back across a clock change", () => {
    // Sydney moves its clocks forward on 4 October 2026.
    const earlier = daysBefore("2026-10-05T01:00:00Z", 3, "Sydney");
    expect(formatMinutes(toLocalTime("2026-10-05T01:00:00Z", "Sydney").minuteOfDay)).toBe("12:00 pm");
    expect(formatMinutes(toLocalTime(earlier, "Sydney").minuteOfDay)).toBe("12:00 pm");
    expect(earlier).toBe("2026-10-02T02:00:00.000Z");
  });
  it("finds the next time a clock shows a time", () => {
    expect(nextTimeAt("15:30", start, "Brisbane")).toBe("2026-12-29T05:30:00.000Z");
    expect(nextTimeAt("01:20", start, "Brisbane")).toBe("2026-12-29T15:20:00.000Z");
  });
});

it("logs for an earlier day with the same time of day and the chosen day", () => {
  const profile = { timeZone: "Brisbane", dayStart: "15:00" } as const;
  expect(logTimes(start, profile)).toEqual({ loggedAt: start, wellnessDay: "2026-12-28" });
  expect(logTimes(start, profile, 2)).toEqual({ loggedAt: "2026-12-26T15:20:00.000Z", wellnessDay: "2026-12-26" });
});

it("counts whole days", () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(daysBetween("2026-12-01", "2026-12-31")).toBe(30);
  expect(formatDay("2026-12-31")).toBe("Thu 31 Dec");
});

it("reads ranges that pass midnight", () => {
  expect(isWithin(60, 19 * 60, 7 * 60)).toBe(true);
  expect(isWithin(7 * 60, 19 * 60, 7 * 60)).toBe(false);
  expect(isWithin(8 * 60, 8 * 60, 15 * 60)).toBe(true);
});

it("uses the zone that belongs to the role", () => {
  const company = { timeZone: "Adelaide" } as const;
  const profile = { timeZone: "Perth" } as const;
  expect(zoneFor("employee", company, profile)).toBe("Perth");
  expect(zoneFor("company", company, profile)).toBe("Adelaide");
  expect(zoneFor("coach", company, null)).toBe("Brisbane");
  expect(zoneFor("super", company, null)).toBe("Brisbane");
});
