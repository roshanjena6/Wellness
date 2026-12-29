import { describe, expect, it } from "vitest";
import { addHours, formatClock, formatDate, formatMinutes, toLocalTime, weekdayOf, wellnessDayOf } from "./time";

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
