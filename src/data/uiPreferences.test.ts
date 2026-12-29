import { beforeEach, expect, it } from "vitest";
import { loadUiPreferences, saveUiPreferences } from "./uiPreferences";

beforeEach(() => {
  localStorage.clear();
});
it("remembers the menu choice", () => {
  expect(loadUiPreferences()).toEqual({ menuCollapsed: null });
  saveUiPreferences({ menuCollapsed: true });
  expect(loadUiPreferences()).toEqual({ menuCollapsed: true });
});
it("ignores damaged data", () => {
  localStorage.setItem("workwell:ui", "{nope");
  expect(loadUiPreferences()).toEqual({ menuCollapsed: null });
});
