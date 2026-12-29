import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { startStores } from "@/data/stores";
import { getData, updateData } from "@/data/stores/dataStore";
import { closeSession, openSession } from "@/data/stores/sessionStore";
import { formatBytes } from "@/domain/myData";
import { personIn, profileIn, withProfile } from "@/test/fixtures";
import { logFood } from "../eat/service";
import { checkImport, clearMyData, exportMyData, importMyData } from "./service";

const mine = () => profileIn(getData(), "profile-a");
const exported = () => {
  const result = exportMyData();
  if (!result.ok) throw new Error(result.message);
  return result.content;
};
interface File {
  schemaVersion: number;
  account: { email: string };
  profile: Record<string, unknown>;
  notifications: Record<string, unknown>[];
}
const changed = (change: (file: File) => void) => {
  const file = JSON.parse(exported()) as File;
  change(file);
  return JSON.stringify(file);
};
const check = (content: string) => checkImport(new Blob([content]));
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

describe("Import my data", () => {
  it("brings back everything that was exported", async () => {
    logFood("f0", 2, "Snack");
    const before = mine();
    const content = exported();
    clearMyData();
    expect(mine().foodLog).toHaveLength(0);
    const ready = await check(content);
    expect(ready).toMatchObject({ ok: true });
    if (ready.ok)
      expect(ready.changes[0]).toEqual({ label: "Foods logged", now: 0, next: before.foodLog.length });
    expect(mine().foodLog).toHaveLength(0); // Nothing changes until it is confirmed.
    expect(importMyData(content).ok).toBe(true);
    expect(mine()).toEqual(before);
  });
  it.each([
    ["not JSON", () => "{damaged"],
    ["another app", () => JSON.stringify({ app: "Other" })],
    ["a missing field", () => changed((file) => delete file.profile["foodLog"])],
    ["a number that isn’t one", () => changed((file) => (file.profile["foodLog"] = [{ calories: "lots" }]))],
  ])("refuses %s and changes nothing", async (_, content) => {
    const text = content();
    const before = getData();
    expect(await check(text)).toMatchObject({ ok: false, message: expect.stringContaining("damaged") as string });
    expect(importMyData(text).ok).toBe(false);
    expect(getData()).toBe(before);
  });
  it("refuses a newer version and another person’s file", async () => {
    expect(await check(changed((file) => (file.schemaVersion = 99)))).toMatchObject({
      message: expect.stringContaining("newer version") as string,
    });
    expect(await check(changed((file) => (file.account.email = "someone@else.example")))).toMatchObject({
      message: expect.stringContaining("different account") as string,
    });
  });
  it("brings an older version up to date", async () => {
    const content = changed((file) => {
      file.schemaVersion = 1;
      delete file.profile["badgesInitialised"];
      delete file.profile["gender"];
    });
    expect((await check(content)).ok).toBe(true);
  });
  it("keeps the name and community choices, and drops what this device doesn’t have", () => {
    const content = changed((file) => {
      Object.assign(file.profile, {
        id: "profile-b",
        name: "Someone",
        alias: "Taken",
        inCommunity: true,
        programId: "gone",
        joinedChallengeIds: ["gone"],
        badges: { gone: "2026-12-01T00:00:00Z" },
      });
      file.notifications = [
        {
          id: "n",
          category: "news",
          title: "Hello",
          body: "",
          linkTo: "https://bad.example",
          createdAt: "2026-12-01T00:00:00Z",
          deliverAt: null,
          read: false,
        },
      ];
    });
    updateData((data) => withProfile(data, "profile-a", { inCommunity: false, alias: "Mine" }));
    const { name } = mine();
    expect(importMyData(content).ok).toBe(true);
    expect(mine()).toMatchObject({ id: "profile-a", name, alias: "Mine", inCommunity: false, programId: null });
    expect(mine().joinedChallengeIds).toEqual([]);
    expect(mine().badges).not.toHaveProperty("gone");
    expect(getData().notifications["profile-a"]?.find((item) => item.id === "n")?.linkTo).toBeNull();
  });
  it("needs the Employee role", async () => {
    const content = exported();
    openSession(personIn(getData(), "rev"), "company");
    expect(await check(content)).toMatchObject({ title: "Not allowed" });
    expect(importMyData(content)).toMatchObject({ title: "Not allowed" });
  });
});

it("writes sizes people can read", () => {
  expect(formatBytes(0)).toBe("1 KB");
  expect(formatBytes(300 * 1024)).toBe("300 KB");
  expect(formatBytes(3.42 * 1024 * 1024)).toBe("3.4 MB");
});
