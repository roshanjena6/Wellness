import { describe, expect, it } from "vitest";
import { bandParts, dayFraction, daylight, skyGradient, skyLayout, stars, type SkyDay } from "./geometry";

const day: SkyDay = {
  dayStart: 900,
  shift: { start: 1140, end: 420, label: "Shift, 7:00 pm to 7:00 am" },
  sleep: { from: 510, until: 900 },
  foods: [],
  workouts: [],
};
const state = { hours: 1 + 1 / 3, fullness: 1, drawn: 1, width: 1082 };

describe("sky", () => {
  it("uses the documented heights", () => {
    const height = (fullness: number, width: number) => skyLayout({ ...state, fullness, width }, day).height;
    expect([height(1, 1082), height(1, 374), height(0, 1082), height(0, 374)]).toEqual([570, 560, 226, 224]);
  });
  it("puts now, the shift and sleep on the wellness day", () => {
    const layout = skyLayout(state, day);
    expect(dayFraction(80, 900)).toBeCloseTo(10.333 / 24, 3);
    expect(layout.body.x).toBeCloseTo(58 + (1082 - 116) * (10.333 / 24), 0);
    expect(layout.shift?.paths[0]).not.toBe("");
    expect(layout.shift?.paths[1]).toBe("");
    expect(layout.sleep?.paths[0]).toMatch(/^M/);
  });
  it("wraps bands that cross the day start", () => {
    expect(bandParts(0.9, 0.2)).toEqual([[0.9, 1], [0, 0.2]]);
    expect(bandParts(0.2, 0.5)).toEqual([[0.2, 0.5]]);
    expect(bandParts(0.5, 0)).toEqual([[0.5, 1]]);
  });
  it("shows no shift or sleep without an employee day", () => {
    const layout = skyLayout(state, null);
    expect(layout.shift).toBeNull();
    expect(layout.sleep).toBeNull();
  });
  it("hides the arc in the compact phone header", () => {
    expect(skyLayout({ ...state, fullness: 0, width: 374 }, day).arcOpacity).toBe(0);
  });
  it("cross-fades the sun and moon", () => {
    expect(daylight(5.4)).toBe(0);
    expect(daylight(5.9)).toBeCloseTo(0.5);
    expect(daylight(12)).toBe(1);
    expect(daylight(19.2)).toBe(0);
  });
  it("mixes the palette for any hour", () => {
    expect(skyGradient(0)).toContain("rgb(8,28,23)");
    expect(skyGradient(48)).toBe(skyGradient(0));
    for (let hour = 0; hour < 24; hour += 0.25) expect(skyGradient(hour)).toMatch(/^linear-gradient.*%,rgb\([\d,]+\)\)$/);
  });
  it("always draws the same 90 stars", () => {
    expect(stars).toHaveLength(90);
  });
});
