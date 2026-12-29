import { expect, it } from "vitest";
import { axisFor, labelsThatFit, sliceAt } from "./scale";

it("uses round steps", () => {
  expect(axisFor([1900, 2200])).toEqual({ max: 3000, ticks: [0, 1000, 2000, 3000] });
  expect(axisFor([4])).toEqual({ max: 4, ticks: [0, 1, 2, 3, 4] });
  expect(axisFor([27])).toEqual({ max: 30, ticks: [0, 10, 20, 30] });
  expect(axisFor([])).toEqual({ max: 1, ticks: [0, 1] });
});
it("runs percentages from 0 to 100", () => {
  expect(axisFor([12], 100)).toEqual({ max: 100, ticks: [0, 25, 50, 75, 100] });
});
it("keeps the latest label when they don’t all fit", () => {
  expect(labelsThatFit(7, 500)).toHaveLength(7);
  expect(labelsThatFit(7, 240)).toEqual([0, 2, 4, 6]);
  expect(labelsThatFit(3, 10)).toEqual([2]);
});
it("finds the slice under the pointer", () => {
  expect(sliceAt([1, 2, 1], 0.1)).toBe(0);
  expect(sliceAt([1, 2, 1], 0.5)).toBe(1);
  expect(sliceAt([0, 2, 2], 0)).toBe(1);
  expect(sliceAt([1, 2, 1], 0.99)).toBe(2);
});
