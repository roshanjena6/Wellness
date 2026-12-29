import { describe, expect, it } from "vitest";
import { NOW, personIn, seed, withPerson } from "@/test/fixtures";
import { acceptPasswordLink, changePassword, endEverySession, findPasswordLink, sendResetLink } from "./passwordLinks";

const data = seed();
const sentTo = (email: string, from = data) => {
  const next = sendResetLink(from, NOW, email);
  const link = findPasswordLink(next, next.demoInbox[0]?.id ?? "");
  if (!link) throw new Error("No link was sent");
  return { next, link };
};

describe("reset links", () => {
  it("go to the account's own address, whatever the capitals", () => {
    const { next, link } = sentTo(" JORDAN.pike@redgum.example ");
    expect(next.demoInbox).toHaveLength(1);
    expect(link.email).toMatchObject({ to: "jordan.pike@redgum.example", action: { label: "Reset password", used: false } });
  });
  it("send nothing to unknown or deactivated accounts", () => {
    expect(sendResetLink(data, NOW, "nobody@redgum.example")).toBe(data);
    const deactivated = withPerson(data, "jordan", { status: "Deactivated" });
    expect(sendResetLink(deactivated, NOW, "jordan.pike@redgum.example")).toBe(deactivated);
  });
  it("work once", () => {
    const { next, link } = sentTo("jordan.pike@redgum.example");
    const saved = acceptPasswordLink(next, link, "hash", NOW, "new");
    expect(findPasswordLink(saved, link.email.id)).toBeNull();
    expect(findPasswordLink(saved, "unknown")).toBeNull();
    expect(personIn(saved, "jordan")).toMatchObject({ passwordHash: "hash", sessionVersion: 2 });
    expect(saved.notifications["profile-a"]).toMatchObject([{ title: "Password changed", category: "security" }]);
    expect(saved.demoInbox[0]).toMatchObject({ to: "jordan.pike@redgum.example", subject: "Password changed" });
  });
  it("make an invited person active, with a profile that holds the message", () => {
    const { next, link } = sentTo("luca.ferraro@redgum.example");
    const saved = acceptPasswordLink(next, link, "hash", NOW, "new");
    expect(personIn(saved, "luca")).toMatchObject({ status: "Active", profileId: "new" });
    expect(saved.profiles["new"]).toMatchObject({ name: "Luca", timeZone: "Brisbane" });
    expect(saved.notifications["new"]).toHaveLength(1);
  });
  it("leave the message in an admin's own list", () => {
    const { next, link } = sentTo("priya.shah@redgum.example");
    expect(acceptPasswordLink(next, link, "hash", NOW, "new").notifications["priya"]).toHaveLength(1);
  });
});

it("emails the person who changed the password, not the owner of the sample profile", () => {
  const saved = changePassword(data, "rev", "hash", NOW, "profile-a");
  expect(saved.demoInbox[0]?.to).toBe("reviewer@workwell.example");
});
it("signs out everywhere by raising the version", () => {
  expect(personIn(endEverySession(data, "jordan"), "jordan").sessionVersion).toBe(2);
  expect(endEverySession(data, "ghost")).toBe(data);
});
