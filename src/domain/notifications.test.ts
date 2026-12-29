import { describe, expect, it } from "vitest";
import type { AppData } from "./types";
import { NOW, personIn, profileIn, seed, withProfile, workout } from "@/test/fixtures";
import {
  deliveredTo,
  heldCount,
  notifyPerson,
  notifyProfile,
  quietUntil,
  sendEmail,
  sendReminders,
  unreadCount,
  type Message,
  markRead,
  inboxKeyFor,
} from "./notifications";

const data = seed();
const ID = "profile-a";
const news: Message = { category: "news", title: "Gym closed", body: "Back on Monday.", linkTo: null };
const security: Message = { ...news, category: "security", title: "Password changed" };
/** 10:00 am in Brisbane, inside quiet hours of 8:00 am to 3:30 pm. */
const QUIET = "2026-12-29T00:00:00.000Z";

describe("quiet hours", () => {
  it("ends at the next quiet end time in the person’s zone", () => {
    const profile = profileIn(data, ID);
    expect(quietUntil(NOW, profile)).toBeNull();
    expect(quietUntil(QUIET, profile)).toBe("2026-12-29T05:30:00.000Z");
    expect(quietUntil(QUIET, { ...profile, quietHours: { from: "22:00", until: "11:00" } })).toBe(
      "2026-12-29T01:00:00.000Z",
    );
    expect(quietUntil(QUIET, { ...profile, quietHours: { from: "08:00", until: "08:00" } })).toBeNull();
  });
  it("holds messages until then", () => {
    const next = notifyProfile(data, ID, QUIET, news);
    expect(deliveredTo(next, ID, QUIET)).toEqual([]);
    expect(heldCount(next, ID, QUIET)).toBe(1);
    expect(unreadCount(next, ID, "2026-12-29T05:30:00Z")).toBe(1);
  });
  it("doesn’t hold security messages", () => {
    expect(deliveredTo(notifyProfile(data, ID, QUIET, security), ID, QUIET)).toHaveLength(1);
  });
});

describe("switches and email", () => {
  const change = (preferences: object) =>
    withProfile(data, ID, { preferences: { ...profileIn(data, ID).preferences, ...preferences } });
  it("respects the category switch, except for security", () => {
    const off = change({ news: false });
    expect(notifyProfile(off, ID, NOW, news)).toBe(off);
    expect(notifyProfile(off, ID, NOW, security).notifications[ID]).toHaveLength(1);
  });
  it("emails when asked, and always for security", () => {
    expect(notifyProfile(data, ID, NOW, news).demoInbox).toHaveLength(0);
    expect(notifyProfile(change({ email: true }), ID, NOW, news).demoInbox[0]).toMatchObject({
      to: "jordan.pike@redgum.example",
      subject: "Gym closed",
    });
    expect(notifyProfile(data, ID, NOW, security).demoInbox).toHaveLength(1);
    expect(notifyPerson(data, "lin", NOW, security).demoInbox).toHaveLength(1);
    expect(notifyPerson(data, "lin", NOW, news).demoInbox).toHaveLength(0);
  });
  it("keeps the latest 40 of each", () => {
    let next = data;
    for (let index = 0; index < 45; index++) {
      next = notifyProfile(next, ID, NOW, { ...news, title: String(index) });
      next = sendEmail(next, NOW, { to: "a@b.example", subject: String(index), body: "" });
    }
    expect(next.notifications[ID]).toHaveLength(40);
    expect(next.notifications[ID]?.[0]?.title).toBe("44");
    expect(next.demoInbox).toHaveLength(40);
    expect(next.demoInbox[0]?.subject).toBe("44");
  });
});

describe("reminders", () => {
  /** 5:00 pm in Brisbane on 29 December: two hours before a 7:00 pm shift. */
  const before = "2026-12-29T07:00:00.000Z";
  const titles = (from = data, now = before) => sendReminders(from, ID, now).notifications[ID]?.map(({ title }) => title);
  it("suggests a session before a shift, once a wellness day", () => {
    const next = sendReminders(data, ID, before);
    expect(next.notifications[ID]?.[0]).toMatchObject({
      title: "Time for a session before your shift?",
      body: "Strong before shift fits before you clock on at 7:00 pm.",
      linkTo: "/train/program",
    });
    expect(sendReminders(next, ID, "2026-12-29T07:30:00Z")).toBe(next);
  });
  it.each([
    ["2026-12-29T05:59:00Z", false],
    ["2026-12-29T06:00:00Z", true],
    ["2026-12-29T08:40:00Z", true],
    ["2026-12-29T08:41:00Z", false],
  ])("needs 20 to 180 minutes: %s", (now, due) => {
    expect(titles(data, now)?.includes("Time for a session before your shift?") ?? false).toBe(due);
  });
  it.each([
    ["the shift is off", { shift: { ...profileIn(data, ID).shift, enabled: false } }],
    ["there is no program", { programId: null }],
    ["the program is paused", { programPaused: true }],
    ["a workout is logged", { workoutLog: [workout({ wellnessDay: "2026-12-29" })] }],
  ])("stays quiet when %s", (_, change) => {
    expect(titles(withProfile(data, ID, change)) ?? []).not.toContain("Time for a session before your shift?");
  });
  it("says once when a joined challenge ends today or tomorrow", () => {
    expect(titles(data, NOW)).toBeUndefined();
    const next = sendReminders(data, ID, "2026-12-30T10:00:00Z");
    const ends = next.notifications[ID]?.filter(({ title }) => title === "December movement ends soon");
    expect(ends).toEqual([expect.objectContaining({ body: "It finishes on Thu 31 Dec.", linkTo: "/challenges" })]);
    expect(sendReminders(next, ID, "2026-12-30T10:01:00Z")).toBe(next);
  });
});

describe("reading", () => {
  const send = (from: AppData, title: string) =>
    notifyPerson(from, "lin", NOW, { category: "news", title, body: "", linkTo: null });
  const two = send(send(seed(), "First"), "Second");
  it("marks one, or all", () => {
    const id = two.notifications["lin"]?.[0]?.id;
    expect(unreadCount(markRead(two, "lin", NOW, id), "lin", NOW)).toBe(1);
    const all = markRead(two, "lin", NOW);
    expect(unreadCount(all, "lin", NOW)).toBe(0);
    expect(markRead(all, "lin", NOW)).toBe(all);
  });
  it("leaves those held for quiet hours unread", () => {
    const held = {
      ...two,
      notifications: { lin: (two.notifications["lin"] ?? []).map((item) => ({ ...item, deliverAt: "2027-01-01T00:00:00Z" })) },
    };
    expect(markRead(held, "lin", NOW)).toBe(held);
  });
  it("shows the profile's list to an employee, and the person's own in other roles", () => {
    const data = seed();
    const viewer = { person: personIn(data, "amara"), companyId: "a" };
    expect(inboxKeyFor(data, { ...viewer, role: "company" })).toBe("amara");
    expect(inboxKeyFor(data, { person: personIn(data, "jordan"), companyId: "a", role: "employee" })).toBe("profile-a");
    expect(inboxKeyFor(data, { person: personIn(data, "rev"), companyId: "b", role: "employee" })).toBe("profile-b");
  });
});
