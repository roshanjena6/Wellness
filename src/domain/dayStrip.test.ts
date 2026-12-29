import { expect, it } from "vitest";
import { percentOfDay, stripBlocks } from "./dayStrip";

it("measures from the start of the day", () => {
  expect(percentOfDay(15 * 60, "15:00")).toBe(0);
  expect(percentOfDay(3 * 60, "15:00")).toBe(50);
});

it.each([
  ["inside the day, past midnight", "21:00", "03:00", [{ left: 25, width: 25 }]],
  ["ending as the day ends", "09:00", "15:00", [{ left: 75, width: 25 }]],
  ["across the start of the day", "09:00", "21:00", [{ left: 75, width: 25 }, { left: 0, width: 25 }]],
  ["the same time twice, a full day", "15:00", "15:00", [{ left: 0, width: 100 }]],
])("places a stretch %s", (_, from, until, blocks) => {
  expect(stripBlocks(from, until, "15:00")).toEqual(blocks);
});
