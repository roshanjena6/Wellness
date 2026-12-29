import { expect, it } from "vitest";
import { contrastHint, contrastRatio, initialsOf, needsEdge, normaliseHex, textColourOn } from "./branding";

it("normalises hex colours", () => {
  expect(normaliseHex("2c7965")).toBe("#2C7965");
  expect(normaliseHex(" #abc ")).toBe("#AABBCC");
  for (const bad of ["", "#12", "#12345", "red", "#GGGGGG"]) expect(normaliseHex(bad)).toBeNull();
});
it("picks readable text and edges", () => {
  expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21);
  expect(textColourOn("#173F35")).toBe("#FFFFFF");
  expect(textColourOn("#C4DD8B")).toBe("#000000");
  expect(needsEdge("#FFFFFF", "#ffffff")).toBe(true);
  expect(needsEdge("#173F35", "#ffffff")).toBe(false);
  expect(needsEdge("#173F35", "#13231e")).toBe(true);
  expect(contrastHint("#173F35")).toMatch(/^White text on this colour has 11\.\d:1 contrast$/);
});
it("makes initials", () => {
  expect(initialsOf("Red Gum Logistics")).toBe("RG");
  expect(initialsOf("  ")).toBe("");
});
