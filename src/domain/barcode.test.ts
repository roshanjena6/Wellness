import { expect, it } from "vitest";
import { foodCatalogue } from "@/data/seed";
import { barcodeBars, findByBarcode, normaliseBarcode } from "./barcode";

it("knows the test codes", () => {
  expect(findByBarcode(normaliseBarcode("2000000000015") ?? "", [], foodCatalogue)?.name).toBe("Tuna in springwater");
  expect(normaliseBarcode("9300000000019")).toBe("9300000000019");
  expect(findByBarcode("9300000000019", [], foodCatalogue)).toBeNull();
  expect(normaliseBarcode("1234567890123")).toBeNull();
});
it("pads EAN-8 and UPC-A codes", () => {
  expect(normaliseBarcode("96385074")).toBe("0000096385074");
  expect(normaliseBarcode("036000291452")).toBe("0036000291452");
});
it.each(["", "123", "20000000000AB", "20000000000155"])("refuses “%s”", (code) => {
  expect(normaliseBarcode(code)).toBeNull();
});
it("looks in the person’s own foods first", () => {
  const own = foodCatalogue.filter((food) => food.barcode === null).slice(0, 1);
  const mine = own.map((food) => ({ ...food, name: "Mine", barcode: "2000000000015" }));
  expect(findByBarcode("2000000000015", mine, foodCatalogue)?.name).toBe("Mine");
});
it("draws 95 bars and gaps, with guards at both ends and in the middle", () => {
  const bars = barcodeBars("2000000000015");
  expect(bars).toHaveLength(95);
  expect(bars).toMatch(/^101[01]{42}01010[01]{42}101$/);
  // The last digit, 5, on the right-hand side.
  expect(bars.slice(-10, -3)).toBe("1001110");
});
