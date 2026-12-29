import { beforeEach, expect, it } from "vitest";
import { clearAttempts, loadAttempts, saveAttempts } from "./signInAttempts";
import { loadUiPreferences, saveUiPreferences } from "./uiPreferences";

const defaults = { menuCollapsed: null, programView: "list", historyPageSize: 10, theme: "device" };
beforeEach(() => {
  localStorage.clear();
});

it("remembers each choice without losing the others", () => {
  expect(loadUiPreferences()).toEqual(defaults);
  saveUiPreferences({ menuCollapsed: true });
  saveUiPreferences({ historyPageSize: 50 });
  saveUiPreferences({ theme: "dark" });
  expect(loadUiPreferences()).toEqual({ ...defaults, menuCollapsed: true, historyPageSize: 50, theme: "dark" });
});
it("ignores damaged data", () => {
  localStorage.setItem("workwell:ui", "{nope");
  expect(loadUiPreferences()).toEqual(defaults);
  localStorage.setItem("workwell:ui", JSON.stringify({ menuCollapsed: true, programView: "grid", historyPageSize: 7, theme: "pink" }));
  expect(loadUiPreferences()).toEqual({ ...defaults, menuCollapsed: true });
});

it("counts wrong sign-ins for each email, whatever the capitals", () => {
  saveAttempts("A@x.example", { failed: 2, lockedUntil: 0 });
  saveAttempts("b@x.example", { failed: 1, lockedUntil: 0 });
  expect(loadAttempts(" a@X.example ")).toEqual({ failed: 2, lockedUntil: 0 });
  saveAttempts("a@x.example", null);
  expect(loadAttempts("a@x.example")).toBeUndefined();
  expect(loadAttempts("b@x.example")).toBeDefined();
  clearAttempts();
  expect(loadAttempts("b@x.example")).toBeUndefined();
  expect(loadAttempts("constructor")).toBeUndefined();
});
