import { expect, it } from "vitest";
import { greetingFor, isOnShift } from "./greeting";

const night = { enabled: true, preset: "Night", start: "19:00", end: "07:00" } as const;
const off = { ...night, enabled: false };

it("knows when an overnight shift is on", () => {
  expect(isOnShift(80, night)).toBe(true);
  expect(isOnShift(7 * 60, night)).toBe(false);
  expect(isOnShift(19 * 60, night)).toBe(true);
  expect(isOnShift(80, off)).toBe(false);
});
it.each([
  [4 * 60 + 59, "Quiet hours, Jordan"],
  [5 * 60, "Good morning, Jordan"],
  [12 * 60, "Good afternoon, Jordan"],
  [17 * 60, "Good evening, Jordan"],
])("greets at minute %i", (minute, text) => {
  expect(greetingFor(minute, off, "Jordan")).toBe(text);
});
it("puts the shift first", () => {
  expect(greetingFor(80, night, "Jordan")).toBe("You’re on shift, Jordan");
});
