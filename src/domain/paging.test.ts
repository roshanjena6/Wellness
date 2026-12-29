import { expect, it } from "vitest";
import { clampPage, pageCount, pagerItems, rangeText } from "./paging";

const text = (page: number, pages: number) =>
  pagerItems(page, pages)
    .map((item) => (item.kind === "gap" ? "…" : item.page + 1))
    .join(" ");

it("shows the first page, neighbours and the last page", () => {
  expect(text(0, 26)).toBe("1 2 … 26");
  expect(text(1, 26)).toBe("1 2 3 … 26");
  expect(text(3, 26)).toBe("1 2 3 4 5 … 26");
  expect(text(12, 26)).toBe("1 … 12 13 14 … 26");
  expect(text(25, 26)).toBe("1 … 25 26");
  expect(text(0, 2)).toBe("1 2");
});
it("describes the range", () => {
  expect(rangeText(1, 10, 258, "entries")).toBe("Showing 11 to 20 of 258 entries");
  expect(rangeText(25, 10, 258, "entries")).toBe("Showing 251 to 258 of 258 entries");
  expect(rangeText(0, 10, 8, "entries")).toBe("Showing all 8 entries");
});
it("steps back when the last page empties", () => {
  expect(clampPage(5, 50, 10)).toBe(4);
  expect(clampPage(3, 0, 10)).toBe(0);
  expect(pageCount(0, 10)).toBe(1);
});
