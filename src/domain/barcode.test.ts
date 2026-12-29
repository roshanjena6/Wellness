import { expect, it } from "vitest";
import { foodCatalogue } from "@/data/seed";
import { findByBarcode, normaliseBarcode } from "./barcode";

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
