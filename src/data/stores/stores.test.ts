import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IDLE_LIMIT } from "@/domain/accounts";
import { personIn, withPerson } from "@/test/fixtures";
import { NotAllowedError } from "../analytics";
import { DATA_KEY } from "../localRepository";
import { loadAttempts, saveAttempts } from "../signInAttempts";
import { resetDemo, startStores } from ".";
import { analytics, setChartData, useChartDataStore } from "./chartDataStore";
import { getNow, moveClock, setRealTime, startClock, useClockStore } from "./clockStore";
import { getData, repository, updateData, useDataStore } from "./dataStore";
import {
  changeSession,
  closeSession,
  currentSession,
  currentViewer,
  openSession,
  touchSession,
  useSessionStore,
} from "./sessionStore";

let stop: () => void = () => undefined;
const restart = async () => {
  stop();
  stop = await startStores();
};
const fromOtherTab = (key: string, value: unknown) => {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new StorageEvent("storage", { key, storageArea: localStorage }));
};
const saved = () => JSON.parse(localStorage.getItem(DATA_KEY) ?? "null") as { posts: unknown[] } | null;
const removePosts = () => {
  updateData((data) => ({ ...data, posts: [] }));
};

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
  localStorage.clear();
  closeSession();
  setChartData("ok");
  await restart();
});
afterEach(async () => {
  if (vi.isFakeTimers()) await vi.runOnlyPendingTimersAsync();
  stop();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("saving", () => {
  it("saves once for several changes within 300 ms", async () => {
    const save = vi.spyOn(repository, "save");
    removePosts();
    updateData((data) => ({ ...data, documents: [] }));
    await vi.advanceTimersByTimeAsync(299);
    expect(save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(save).toHaveBeenCalledOnce();
    expect(saved()).toMatchObject({ posts: [], documents: [] });
  });
  it("saves at once when the page is hidden", () => {
    removePosts();
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    expect(saved()?.posts).toEqual([]);
  });
  it("keeps changes after a reload", async () => {
    removePosts();
    await vi.advanceTimersByTimeAsync(300);
    await restart();
    expect(getData().posts).toEqual([]);
  });
  it("does nothing when nothing changed", async () => {
    updateData((data) => data);
    await vi.advanceTimersByTimeAsync(1000);
    expect(saved()).toBeNull();
  });
  it("reports a full browser, then recovers", async () => {
    const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    removePosts();
    await vi.advanceTimersByTimeAsync(300);
    expect(useDataStore.getState().failedSaves).toBe(1);
    expect(getData().posts).toEqual([]);
    full.mockRestore();
    updateData((data) => ({ ...data, documents: [] }));
    await vi.advanceTimersByTimeAsync(300);
    expect(useDataStore.getState().failedSaves).toBe(0);
  });
});

describe("other tabs", () => {
  it("picks up their data, clock and sign-out", async () => {
    openSession(personIn(getData(), "jordan"));
    fromOtherTab(DATA_KEY, { ...getData(), posts: [] });
    await vi.advanceTimersByTimeAsync(0);
    expect(getData().posts).toEqual([]);
    fromOtherTab("workwell:clock", { useRealTime: false, now: "2026-12-30T00:00:00Z" });
    expect(getNow()).toBe("2026-12-30T00:00:00Z");
    fromOtherTab("workwell:session", null);
    expect(currentSession().signedIn).toBe(false);
  });
  it("keeps this tab’s role and company", () => {
    openSession(personIn(getData(), "rev"));
    const { session } = useSessionStore.getState();
    fromOtherTab("workwell:session", { ...session, role: "coach", companyId: "c", lastActiveAt: "2030-01-01T00:00:00Z" });
    expect(useSessionStore.getState().session).toMatchObject({
      role: "employee",
      companyId: "a",
      lastActiveAt: "2030-01-01T00:00:00Z",
    });
  });
});

describe("the demo clock", () => {
  it("starts at 1:20 am in Brisbane, moves and is remembered", async () => {
    expect(useClockStore.getState()).toEqual(startClock);
    moveClock(1);
    moveClock(6);
    await restart();
    expect(getNow()).toBe("2026-12-28T22:20:00.000Z");
  });
  it("follows the device clock, and stays put when that is turned off", async () => {
    vi.setSystemTime("2027-02-03T04:05:00Z");
    setRealTime(true);
    await vi.advanceTimersByTimeAsync(65_000);
    expect(useClockStore.getState().now.slice(0, 16)).toBe("2027-02-03T04:06");
    moveClock(6);
    expect(getNow()).toBe("2027-02-03T04:06:05.000Z");
    setRealTime(false);
    await vi.advanceTimersByTimeAsync(600_000);
    expect(getNow()).toBe("2027-02-03T04:06:05.000Z");
  });
  it("ignores a damaged clock", async () => {
    localStorage.setItem("workwell:clock", '{"useRealTime":false,"now":"later"}');
    await restart();
    expect(useClockStore.getState()).toEqual(startClock);
  });
});

describe("the session", () => {
  it("is remembered after a reload", async () => {
    openSession(personIn(getData(), "amara"));
    changeSession({ role: "company" });
    await restart();
    expect(currentViewer()).toMatchObject({ person: { id: "amara" }, role: "company", companyId: "a" });
  });
  it("ends after 30 minutes without activity, and a late click doesn’t bring it back", () => {
    openSession(personIn(getData(), "jordan"));
    vi.setSystemTime(Date.now() + IDLE_LIMIT - 1);
    touchSession();
    vi.setSystemTime(Date.now() + IDLE_LIMIT);
    expect(currentSession().signedIn).toBe(true);
    vi.setSystemTime(Date.now() + 1);
    touchSession();
    expect(currentSession()).toEqual({ signedIn: false, reason: "idle" });
    expect(currentViewer()).toBeNull();
  });
  it("ends when the account changes", () => {
    openSession(personIn(getData(), "jordan"));
    updateData((data) => withPerson(data, "jordan", { sessionVersion: 7 }));
    expect(currentSession()).toEqual({ signedIn: false, reason: "elsewhere" });
  });
});

describe("Reset demo", () => {
  it("puts everything back and keeps a sample person signed in", async () => {
    updateData((data) => withPerson({ ...data, posts: [] }, "jordan", { sessionVersion: 4 }));
    openSession(personIn(getData(), "jordan"));
    moveClock(6);
    setChartData("error");
    saveAttempts("a@x.example", { failed: 1, lockedUntil: 0 });
    const { resets } = useDataStore.getState();
    vi.useRealTimers();
    await resetDemo();
    expect(getData().posts).toHaveLength(3);
    expect(useClockStore.getState()).toEqual(startClock);
    expect(useChartDataStore.getState().chartData).toBe("ok");
    expect(loadAttempts("a@x.example")).toBeUndefined();
    expect(useDataStore.getState().resets).toBe(resets + 1);
    expect(currentSession()).toMatchObject({ signedIn: true, person: { id: "jordan" } });
  });
  it("signs out someone who isn’t in the sample data", async () => {
    const mei = { ...personIn(getData(), "jordan"), id: "mei" };
    updateData((data) => ({ ...data, people: [...data.people, mei] }));
    openSession(mei);
    vi.useRealTimers();
    await resetDemo();
    expect(currentSession().signedIn).toBe(false);
  });
});

describe("reports", () => {
  const settle = async <Value>(promise: Promise<Value>) => {
    const outcome = promise.then(
      (value) => ({ value }),
      (error: unknown) => ({ error }),
    );
    await vi.advanceTimersByTimeAsync(480);
    return outcome;
  };
  it("take about 480 ms", async () => {
    openSession(personIn(getData(), "amara"));
    changeSession({ role: "company" });
    const done = vi.fn();
    void analytics.engagement("a", 6).then(done);
    await vi.advanceTimersByTimeAsync(479);
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(done).toHaveBeenCalledOnce();
  });
  it("refuse other companies, other roles and signed-out people", async () => {
    expect(await settle(analytics.engagement("a", 6))).toEqual({ error: expect.any(NotAllowedError) });
    openSession(personIn(getData(), "amara"));
    expect(await settle(analytics.engagement("a", 6))).toEqual({ error: expect.any(NotAllowedError) });
    changeSession({ role: "company" });
    expect(await settle(analytics.engagement("b", 6))).toEqual({ error: expect.any(NotAllowedError) });
    expect(await settle(analytics.overview(6))).toEqual({ error: expect.any(NotAllowedError) });
    openSession(personIn(getData(), "lin"));
    expect(await settle(analytics.overview(6))).toMatchObject({ value: { to: 23 } });
  });
  it("never carry a hidden department’s numbers", async () => {
    openSession(personIn(getData(), "amara"));
    changeSession({ role: "company" });
    const result = await settle(analytics.engagement("a", 6));
    expect(result).toMatchObject({
      value: { departments: [{}, {}, {}, { name: "Safety", hidden: true }] },
    });
  });
  it("follow the Chart data control", async () => {
    openSession(personIn(getData(), "lin"));
    setChartData("empty");
    expect(await settle(analytics.overview(3))).toMatchObject({ value: { months: [], companies: [] } });
    setChartData("error");
    expect(await settle(analytics.overview(3))).toHaveProperty("error");
    setChartData("loading");
    const done = vi.fn();
    void analytics.overview(3).then(done, done);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(done).not.toHaveBeenCalled();
  });
});
