import "fake-indexeddb/auto";
import { afterEach, beforeEach, expect, it } from "vitest";
import { startStores } from "@/data/stores";
import { getData } from "@/data/stores/dataStore";
import { closeSession, openSession } from "@/data/stores/sessionStore";
import { quietUntil } from "@/domain/notifications";
import { NOW, personIn, profileIn } from "@/test/fixtures";
import {
  choosePreset,
  presetTimes,
  saveDay,
  saveOwnDetails,
  setPreference,
  setQuietHours,
  setShiftEnabled,
  setWidget,
} from "./service";

const mine = () => profileIn(getData(), "profile-a");
let stop: () => void;

beforeEach(async () => {
  localStorage.clear();
  stop = await startStores();
  openSession(personIn(getData(), "jordan"), "employee");
});
afterEach(() => {
  closeSession();
  stop();
});

const details = {
  firstName: " Jo ",
  lastName: "Nguyen",
  name: " JJ ",
  gender: "non-binary",
  age: 41,
  heightCm: 180,
  weightKg: 82.5,
} as const;
it("saves your details in the directory, the profile and the calculator", () => {
  const { target, calculator } = mine();
  expect(saveOwnDetails(details).ok).toBe(true);
  expect(personIn(getData(), "jordan")).toMatchObject({ firstName: "Jo", lastName: "Nguyen" });
  expect(mine()).toMatchObject({ name: "JJ", gender: "non-binary", target });
  expect(mine().calculator).toEqual({ ...calculator, age: 41, heightCm: 180, weightKg: 82.5 });
});
it.each([
  ["firstName", { firstName: " " }],
  ["lastName", { lastName: "" }],
  ["name", { name: " " }],
  ["age", { age: 17 }],
  ["heightCm", { heightCm: 221 }],
  ["weightKg", { weightKg: Number.NaN }],
])("refuses a wrong %s and saves nothing", (field, wrong) => {
  const before = getData();
  expect(saveOwnDetails({ ...details, ...wrong })).toMatchObject({ ok: false, field });
  expect(getData()).toBe(before);
});
it("only changes details in the Employee role", () => {
  openSession(personIn(getData(), "rev"), "company");
  const before = getData();
  expect(saveOwnDetails(details).ok).toBe(false);
  expect(getData()).toBe(before);
});

it("a preset sets all five times", () => {
  expect(choosePreset("Afternoon").ok).toBe(true);
  expect(mine()).toMatchObject({
    shift: { enabled: true, preset: "Afternoon", start: "14:00", end: "22:30" },
    sleep: { from: "00:30", until: "08:30" },
    dayStart: "08:00",
  });
});

it("saves the day, and past entries stay on theirs", () => {
  const { foodLog, workoutLog } = mine();
  expect(saveDay({ ...presetTimes("Night"), dayStart: "00:00" }, "Perth").ok).toBe(true);
  expect(mine()).toMatchObject({ dayStart: "00:00", timeZone: "Perth" });
  expect(mine().foodLog).toBe(foodLog);
  expect(mine().workoutLog).toBe(workoutLog);
});

it("refuses an empty time and names the field", () => {
  const before = getData();
  expect(saveDay({ ...presetTimes("Night"), sleepUntil: "" }, "Perth")).toMatchObject({ field: "sleepUntil" });
  expect(setQuietHours({ from: "08:00", until: "25:00" })).toMatchObject({ field: "until" });
  expect(getData()).toBe(before);
});

it("saves switches one at a time", () => {
  setShiftEnabled(false);
  setPreference("email", true);
  setWidget("badges", false);
  expect(mine()).toMatchObject({
    shift: { enabled: false, preset: "Night" },
    preferences: { workout: true, email: true },
    widgets: { challenge: true, badges: false, recommend: true },
  });
});

it("uses the new quiet hours", () => {
  expect(quietUntil(NOW, mine())).toBeNull();
  setQuietHours({ from: "22:00", until: "06:00" });
  expect(quietUntil(NOW, mine())).toBe("2026-12-28T20:00:00.000Z");
});

it.each(["company", "coach", "super"] as const)("refuses the %s role", (role) => {
  openSession(personIn(getData(), "rev"), role);
  const before = getData();
  for (const result of [
    choosePreset("Morning"),
    saveDay(presetTimes("Morning"), "Perth"),
    setShiftEnabled(false),
    setPreference("news", false),
    setQuietHours({ from: "01:00", until: "02:00" }),
    setWidget("badges", false),
  ])
    expect(result).toMatchObject({ ok: false, title: "Not allowed" });
  expect(getData()).toBe(before);
});
