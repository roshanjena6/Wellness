import { expect, it } from "vitest";
import { firstPageOf, isSignedOutPath, roleOfPath, rolePages } from "./navigation";

it("finds the role for an address", () => {
  expect(roleOfPath("/train/history")).toBe("employee");
  expect(roleOfPath("/company/people")).toBe("company");
  expect(roleOfPath("/platform/audit")).toBe("super");
  expect(roleOfPath("/account")).toBeNull();
  expect(roleOfPath("/trainers")).toBeNull();
});
it("knows the signed-out pages", () => {
  expect(isSignedOutPath("/set-password/abc")).toBe(true);
  expect(isSignedOutPath("/today")).toBe(false);
});
it("fits the phone bar", () => {
  for (const pages of Object.values(rolePages)) expect(pages.filter((item) => !item.more).length).toBeLessThanOrEqual(5);
  expect(firstPageOf("coach")).toBe("/coach/programs");
});
