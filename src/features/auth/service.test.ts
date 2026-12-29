import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetDemo, startStores } from "@/data/stores";
import { getData, updateData } from "@/data/stores/dataStore";
import { closeSession, currentSession, useSessionStore } from "@/data/stores/sessionStore";
import { DEMO_PASSWORD } from "@/domain/accounts";
import { personIn, withCompany, withPerson } from "@/test/fixtures";
import * as account from "../account/service";
import { markAsRead } from "../notifications/service";
import { useAuthStore } from "./authStore";
import {
  changeCompany,
  changeRole,
  requestReset,
  setPassword,
  signIn,
  signInAsDemo,
  signOutEverywhere,
  startSessionChecks,
  verifyCode,
} from "./service";

const JORDAN = "jordan.pike@redgum.example";
const NEW = "nightowl2026";
const session = () => useSessionStore.getState().session;
const settle = () => new Promise<void>((done) => queueMicrotask(done));
let stops: (() => void)[] = [];

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: Date.parse("2026-12-29T00:00:00Z") });
  localStorage.clear();
  closeSession();
  useAuthStore.setState({ pending: null, ending: null, inboxOpen: false });
  stops = [await startStores()];
  stops.push(startSessionChecks());
});
afterEach(() => {
  for (const stop of stops.reverse()) stop();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("signing in", () => {
  it("opens the first role, or the one that has the page they wanted", async () => {
    expect(await signIn(JORDAN, DEMO_PASSWORD)).toMatchObject({ ok: true, needsCode: false });
    expect(session()).toMatchObject({ personId: "jordan", role: "employee", companyId: "a" });
    signInAsDemo("amara", "/company/reports");
    expect(session()).toMatchObject({ personId: "amara", role: "company" });
    signInAsDemo("jordan", "/company/reports");
    expect(session()?.role).toBe("employee");
  });
  it("locks at the fifth wrong try, even for the right password, then opens again", async () => {
    for (let tries = 0; tries < 4; tries++)
      expect(await signIn(JORDAN, "wrong")).toMatchObject({ title: "Sign-in failed" });
    expect(await signIn(JORDAN, "wrong")).toMatchObject({ title: "Sign-in is locked" });
    vi.advanceTimersByTime(20_000);
    expect(await signIn(JORDAN, DEMO_PASSWORD)).toMatchObject({
      message: "Too many tries. Wait 40 seconds, then try again.",
    });
    vi.advanceTimersByTime(40_000);
    expect((await signIn(JORDAN, DEMO_PASSWORD)).ok).toBe(true);
  });
  it("doesn’t count an empty password as a try", async () => {
    for (let tries = 0; tries < 6; tries++) expect(await signIn(JORDAN, "")).toMatchObject({ title: "Sign-in failed" });
  });
  it("asks for the emailed code when it is on", async () => {
    updateData((data) => withPerson(data, "jordan", { mfaEnabled: true }));
    expect(await signIn(JORDAN, DEMO_PASSWORD)).toMatchObject({ needsCode: true });
    expect(session()).toBeNull();
    expect(verifyCode("x")).toMatchObject({ field: "code" });
    const code = /\d{6}/.exec(getData().demoInbox[0]?.body ?? "")?.[0] ?? "";
    expect(verifyCode(code).ok).toBe(true);
    expect(session()?.personId).toBe("jordan");
  });
  it("sends an old code back to sign-in", async () => {
    updateData((data) => withPerson(data, "jordan", { mfaEnabled: true }));
    await signIn(JORDAN, DEMO_PASSWORD);
    vi.advanceTimersByTime(600_000);
    expect(verifyCode("123456")).toMatchObject({ message: "That code has expired. Sign in again for a new one.", leavesPage: true });
  });
  it("opens only sample accounts from the demo list, and none from a paused company", () => {
    updateData((data) => withPerson(withCompany(data, "b", { status: "suspended" }), "callum", { isDemo: false }));
    expect(signInAsDemo("callum")).toMatchObject({ title: "Not allowed" });
    expect(signInAsDemo("tess")).toMatchObject({ message: "Your company’s access is paused. Contact your company admin." });
    expect(session()).toBeNull();
  });
});

describe("passwords", () => {
  it("a reset link works once, and the old password stops working", async () => {
    expect(requestReset("not an email")).toMatchObject({ field: "email" });
    requestReset(JORDAN);
    const id = getData().demoInbox[0]?.id ?? "";
    expect(await setPassword(id, "short", "short")).toMatchObject({ field: "password" });
    expect((await setPassword(id, NEW, NEW)).ok).toBe(true);
    await settle();
    expect(session()).toMatchObject({ personId: "jordan", sessionVersion: 2 });
    expect(await setPassword(id, NEW, NEW)).toMatchObject({ title: "Password not saved" });
    expect((await signIn(JORDAN, DEMO_PASSWORD)).ok).toBe(false);
    expect((await signIn(JORDAN, NEW)).ok).toBe(true);
  });
  it("saves nothing while the company is paused", async () => {
    requestReset(JORDAN);
    updateData((data) => withCompany(data, "a", { status: "suspended" }));
    expect(await setPassword(getData().demoInbox[0]?.id ?? "", NEW, NEW)).toMatchObject({ title: "You can’t sign in" });
    expect(personIn(getData(), "jordan").passwordHash).toBeNull();
  });
  it("changing it keeps this session and ends the others", async () => {
    signInAsDemo("jordan");
    expect(await account.changePassword("wrong", NEW, NEW)).toMatchObject({ field: "current" });
    expect(await account.changePassword(DEMO_PASSWORD, NEW, "different1")).toMatchObject({ field: "repeated" });
    expect((await account.changePassword(DEMO_PASSWORD, NEW, NEW)).ok).toBe(true);
    await settle();
    expect(session()).toMatchObject({ personId: "jordan", sessionVersion: 2 });
  });
  it("another tab keeps its session when the password changes there", async () => {
    signInAsDemo("jordan");
    // The session arrives first, then the data.
    localStorage.setItem("workwell:session", JSON.stringify({ ...session(), sessionVersion: 2 }));
    window.dispatchEvent(new StorageEvent("storage", { key: "workwell:session", storageArea: localStorage }));
    await settle();
    expect(currentSession().signedIn).toBe(true);
    updateData((data) => withPerson(data, "jordan", { sessionVersion: 2 }));
    await settle();
    expect(currentSession().signedIn).toBe(true);
  });
});

describe("session checks", () => {
  it("signs out someone who is deactivated, with an error that stays", async () => {
    signInAsDemo("jordan");
    updateData((data) => withPerson(data, "jordan", { status: "Deactivated" }));
    await settle();
    expect(session()).toBeNull();
    expect(useAuthStore.getState().ending).toMatchObject({ error: { stays: true, title: "You can’t sign in" } });
  });
  it("signs out after 30 idle minutes, before the next press does anything", () => {
    signInAsDemo("jordan");
    vi.advanceTimersByTime(29 * 60_000);
    window.dispatchEvent(new Event("pointerdown"));
    vi.advanceTimersByTime(29 * 60_000);
    window.dispatchEvent(new Event("keydown"));
    expect(session()).not.toBeNull();
    vi.advanceTimersByTime(30 * 60_000 + 1);
    window.dispatchEvent(new Event("pointerdown"));
    expect(session()).toBeNull();
    expect(useAuthStore.getState().ending?.notice).toBe("You were signed out after 30 minutes without activity.");
  });
  it("signs out on every device", () => {
    signInAsDemo("jordan");
    expect(signOutEverywhere().ok).toBe(true);
    expect(session()).toBeNull();
    expect(personIn(getData(), "jordan").sessionVersion).toBe(2);
    expect(signOutEverywhere().ok).toBe(false);
  });
  it("moves someone whose role is taken away", async () => {
    signInAsDemo("amara", "/company/people");
    updateData((data) => withPerson(data, "amara", { roles: ["employee"] }));
    await settle();
    expect(session()?.role).toBe("employee");
  });
  it("stays signed in after Reset demo, even with an older account version", async () => {
    signInAsDemo("jordan");
    await account.changePassword(DEMO_PASSWORD, NEW, NEW);
    await resetDemo();
    await settle();
    expect(session()).toMatchObject({ personId: "jordan", sessionVersion: 1 });
  });
  it("gives people an empty profile the first time they are an employee", () => {
    signInAsDemo("callum");
    const { profileId } = personIn(getData(), "callum");
    expect(getData().profiles[profileId ?? ""]).toMatchObject({ name: "Callum", foodLog: [] });
  });
});

describe("role and company", () => {
  it("refuses those the person doesn’t have", () => {
    signInAsDemo("jordan");
    expect(changeRole("super")).toMatchObject({ title: "Not allowed" });
    expect(changeCompany("b")).toMatchObject({ title: "Not allowed" });
  });
  it("opens the first page of the new role, in a company they may use", () => {
    signInAsDemo("rev");
    expect(changeRole("coach")).toMatchObject({ firstPage: "/coach/programs" });
    expect(changeCompany("c").ok).toBe(true);
    expect(session()).toMatchObject({ role: "coach", companyId: "c" });
  });
});

describe("own data", () => {
  it("exports only in the Employee role", () => {
    signInAsDemo("rev");
    const file = account.exportMyData();
    expect(file.ok && (JSON.parse(file.content) as unknown)).toMatchObject({
      account: { email: "reviewer@workwell.example", company: "Red Gum Logistics" },
      profile: { id: "profile-a" },
    });
    changeRole("company");
    expect(account.exportMyData().ok).toBe(false);
    expect(account.clearMyData().ok).toBe(false);
  });
  it("clears the logs and notifications", async () => {
    signInAsDemo("jordan");
    await account.changePassword(DEMO_PASSWORD, NEW, NEW);
    expect(getData().notifications["profile-a"]).toHaveLength(1);
    expect(markAsRead().ok).toBe(true);
    expect(getData().notifications["profile-a"]?.[0]?.read).toBe(true);
    expect(account.clearMyData().ok).toBe(true);
    expect(getData().profiles["profile-a"]).toMatchObject({ foodLog: [], name: "Jordan" });
    expect(getData().notifications["profile-a"]).toEqual([]);
  });
  it("refuses everything once signed out", async () => {
    expect((await account.changePassword(DEMO_PASSWORD, NEW, NEW)).ok).toBe(false);
    expect(account.setEmailCodes(true).ok).toBe(false);
    expect(markAsRead().ok).toBe(false);
  });
});
