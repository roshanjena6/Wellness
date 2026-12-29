import { describe, expect, it } from "vitest";
import { personIn, seed, withCompany, withPerson } from "@/test/fixtures";
import {
  afterFailedSignIn,
  checkCanSignIn,
  checkEmailCode,
  checkNewPassword,
  checkSession,
  DEMO_PASSWORD,
  findByEmail,
  hashPassword,
  IDLE_LIMIT,
  isEmail,
  isPasswordRight,
  lockedMessage,
  newEmailCode,
  secondsLocked,
  type SignInAttempts,
} from "./accounts";
import type { SessionState } from "./types";

const data = seed();
const jordan = personIn(data, "jordan");

describe("passwords", () => {
  it.each([
    ["short1", "Use at least 10 characters, with a letter and a number"],
    ["onlyletters", "Use at least 10 characters, with a letter and a number"],
    ["1234567890", "Use at least 10 characters, with a letter and a number"],
  ])("refuses %s", (password, message) => {
    expect(checkNewPassword(password, password)).toMatchObject({ ok: false, message });
  });
  it("needs the same password twice", () => {
    expect(checkNewPassword("nightowl2026", "nightowl2027")).toMatchObject({ message: "The two passwords don’t match" });
    expect(checkNewPassword("nightowl2026", "nightowl2026").ok).toBe(true);
  });
  it("saves a salted hash, and the demo password stops working after a change", async () => {
    const passwordHash = await hashPassword("nightowl2026", "jordan");
    expect(passwordHash).toMatch(/^[0-9a-f]{64}$/);
    expect(await hashPassword("nightowl2026", "amara")).not.toBe(passwordHash);
    expect(await isPasswordRight(jordan, DEMO_PASSWORD)).toBe(true);
    const changed = { ...jordan, passwordHash };
    expect(await isPasswordRight(changed, DEMO_PASSWORD)).toBe(false);
    expect(await isPasswordRight(changed, "nightowl2026")).toBe(true);
  });
  it("matches PBKDF2 SHA-256 with 120,000 rounds", async () => {
    const { pbkdf2Sync } = await import("node:crypto");
    expect(await hashPassword("nightowl2026", "jordan")).toBe(
      pbkdf2Sync("nightowl2026", "jordan", 120_000, 32, "sha256").toString("hex"),
    );
  });
  it("gives added people no demo password", async () => {
    expect(await isPasswordRight({ ...jordan, isDemo: false }, DEMO_PASSWORD)).toBe(false);
  });
});

describe("lockout", () => {
  it("locks for 60 seconds at the fifth wrong try", () => {
    let attempts: SignInAttempts | undefined;
    for (let tries = 0; tries < 4; tries++) attempts = afterFailedSignIn(attempts, 1000);
    expect(secondsLocked(attempts, 1000)).toBe(0);
    attempts = afterFailedSignIn(attempts, 1000);
    expect(secondsLocked(attempts, 1000)).toBe(60);
    expect(secondsLocked(attempts, 60_500)).toBe(1);
    expect(secondsLocked(attempts, 61_000)).toBe(0);
    expect(afterFailedSignIn(attempts, 61_000)).toEqual({ failed: 1, lockedUntil: 0 });
  });
  it("says how long is left", () => {
    expect(lockedMessage(60)).toMatchObject({
      title: "Sign-in is locked",
      message: "Too many tries. Wait 60 seconds, then try again.",
    });
  });
});

describe("the sign-in table", () => {
  const paused = withCompany(data, "a", { status: "suspended" });
  it.each([
    ["wrong password", jordan, false, data, "Sign-in failed"],
    ["unknown email", null, false, data, "Sign-in failed"],
    ["not accepted yet", personIn(data, "luca"), false, data, "You can’t sign in yet"],
    ["deactivated", { ...jordan, status: "Deactivated" as const }, true, data, "You can’t sign in"],
    ["company suspended", jordan, true, paused, "You can’t sign in"],
  ])("%s", (_, person, passwordRight, from, title) => {
    expect(checkCanSignIn(person, passwordRight, from)).toMatchObject({ ok: false, title });
  });
  it("tells nobody that an account is deactivated without its password", () => {
    expect(checkCanSignIn({ ...jordan, status: "Deactivated" }, false, data)).toMatchObject({ title: "Sign-in failed" });
  });
  it("keeps the two account messages on screen, and lets the reviewer in", () => {
    expect(checkCanSignIn(jordan, true, paused)).toMatchObject({ stays: true });
    expect(checkCanSignIn(personIn(data, "rev"), true, paused).ok).toBe(true);
  });
  it("finds people whatever the capitals", () => {
    expect(findByEmail(data.people, " JORDAN.PIKE@redgum.example ")?.id).toBe("jordan");
    expect(isEmail("dan.kelly@company")).toBe(false);
  });
});

describe("email codes", () => {
  it("has 6 digits, lasts 10 minutes and works once", () => {
    const code = newEmailCode(0);
    expect(code.value).toMatch(/^\d{6}$/);
    expect(checkEmailCode(code, code.value, 599_999)).toEqual({ result: { ok: true }, code: null });
    expect(checkEmailCode(code, code.value, 600_000).result).toMatchObject({
      message: "That code has expired. Sign in again for a new one.",
    });
  });
  it("allows 5 tries", () => {
    let code = { ...newEmailCode(0), value: "123456" };
    for (let tries = 0; tries < 5; tries++) {
      const answer = checkEmailCode(code, "000000", 1);
      expect(answer.result).toMatchObject({ message: "That code isn’t right. Check the demo inbox and try again." });
      if (answer.code) code = answer.code;
    }
    expect(checkEmailCode(code, "123456", 1).result.ok).toBe(false);
  });
});

describe("session checks", () => {
  const now = Date.parse("2026-12-29T00:00:00Z");
  const session: SessionState = {
    personId: "jordan",
    sessionVersion: jordan.sessionVersion,
    lastActiveAt: new Date(now).toISOString(),
    role: "employee",
    companyId: "a",
  };
  it("keeps a good session as it is", () => {
    expect(checkSession(data, session, now)).toMatchObject({ signedIn: true, moved: false, session });
  });
  it.each([
    ["nobody signed in", data, { personId: null }, "none"],
    ["account gone", data, { personId: "ghost" }, "missing"],
    ["deactivated", withPerson(data, "jordan", { status: "Deactivated" }), {}, "deactivated"],
    ["signed out everywhere", withPerson(data, "jordan", { sessionVersion: 9 }), {}, "elsewhere"],
    ["idle", data, { lastActiveAt: new Date(now - IDLE_LIMIT - 1).toISOString() }, "idle"],
    ["no activity saved", data, { lastActiveAt: null }, "idle"],
  ] as const)("signs out: %s", (_, from, change, reason) => {
    expect(checkSession(from, { ...session, ...change }, now)).toEqual({ signedIn: false, reason });
  });
  it("keeps a session that is newer than the data this tab has", () => {
    expect(checkSession(data, { ...session, sessionVersion: 2 }, now).signedIn).toBe(true);
  });
  it("lasts exactly 30 minutes", () => {
    expect(checkSession(data, session, now + IDLE_LIMIT).signedIn).toBe(true);
  });
  it("moves someone to a role and company they have", () => {
    expect(checkSession(data, { ...session, role: "super", companyId: "b" }, now)).toMatchObject({
      moved: true,
      session: { role: "employee", companyId: "a" },
    });
  });
});
