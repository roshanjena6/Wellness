import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { startStores } from "@/data/stores";
import { getData, repository, updateData } from "@/data/stores/dataStore";
import { closeSession, openSession, useSessionStore } from "@/data/stores/sessionStore";
import { isAppData } from "@/data/appDataCheck";
import type { PersonDetails } from "@/domain/people";
import type { Role } from "@/domain/types";
import { companyIn, personIn } from "@/test/fixtures";
import { sendAnnouncement } from "./announcements/service";
import { useAuthStore } from "./auth/authStore";
import { checkSessionNow } from "./auth/service";
import { saveBranding } from "./branding/service";
import { deleteChallenge, saveChallenge, switchPublished, type ChallengeInput } from "./challenges/adminService";
import { removeDocument, saveDocument, type DocumentInput } from "./documents/adminService";
import { addGroup, deleteGroup, renameGroup } from "./groups/service";
import { addPerson, checkRows, editPerson, exportPeople, importRows, resendInvitation, switchAccess } from "./people/service";
import { exportReport, setMinGroupSize } from "./reports/service";

const signInAs = (id: string, role: Role) => {
  openSession(personIn(getData(), id), role);
};
const kim: PersonDetails = {
  firstName: " Kim ",
  lastName: "Lee",
  email: "kim.lee@redgum.example",
  employeeId: "",
  department: "",
  team: "",
  roles: ["employee"],
};
const walk: ChallengeInput = {
  title: "Walk it off",
  description: "",
  type: "points",
  counts: "both",
  startDay: "2026-12-29",
  endDay: "2027-01-25",
  goalDays: 5,
};
const map: DocumentInput = {
  title: "Site map",
  kind: "Guide",
  audience: "",
  role: "",
  body: "Turn left.",
  link: "",
  allowDownload: true,
  file: null,
};
const brand = { name: "Red Gum", primary: "123456", highlight: "#abc", logo: null };
const lastAction = () => getData().audit[0];
let stop: () => void;

beforeEach(async () => {
  localStorage.clear();
  stop = await startStores();
  signInAs("amara", "company");
});
afterEach(() => {
  closeSession();
  stop();
});

describe("permission", () => {
  const actions: [string, () => unknown][] = [
    ["add a person", () => addPerson(kim)],
    ["edit a person", () => editPerson("jordan", kim)],
    ["deactivate", () => switchAccess("jordan")],
    ["resend", () => resendInvitation("luca")],
    ["check rows", () => checkRows("first_name,last_name,email\nA,B,a@b.example")],
    ["import", () => importRows("first_name,last_name,email\nA,B,a@b.example")],
    ["export people", exportPeople],
    ["add a group", () => addGroup("team", "Night crew")],
    ["rename a group", () => renameGroup("department", "Warehouse", "Depot")],
    ["delete a group", () => deleteGroup("department", "Warehouse")],
    ["set the smallest group", () => setMinGroupSize(5)],
    ["export a report", () => exportReport(6)],
    ["publish a challenge", () => saveChallenge(null, walk)],
    ["add a document", () => saveDocument(null, map)],
    ["remove a document", () => removeDocument("d3")],
    ["announce", () => sendAnnouncement({ title: "Hi", body: "All" })],
    ["change branding", () => saveBranding(brand)],
  ];
  it.each(actions)("an employee can’t %s", async (_, act) => {
    signInAs("jordan", "employee");
    const before = getData();
    expect(await act()).toMatchObject({ ok: false, title: "Not allowed" });
    expect(getData()).toBe(before);
  });
  it("nobody can reach another company’s people, challenges or documents", async () => {
    for (const result of [editPerson("tess", kim), switchAccess("tess"), deleteChallenge("c1"), switchPublished("c1")])
      expect(result.ok).toBe(false);
    expect((await removeDocument("d1")).ok).toBe(false);
    expect((await saveDocument("d4", map)).ok).toBe(false);
  });
  it("an admin of a suspended company can’t change anything", () => {
    updateData((data) => ({
      ...data,
      companies: data.companies.map((item) => (item.id === "a" ? { ...item, status: "suspended" } : item)),
    }));
    expect(addGroup("team", "Night crew").ok).toBe(false);
  });
});

describe("people", () => {
  it("signs a deactivated person out at once", () => {
    signInAs("jordan", "employee");
    const { session } = useSessionStore.getState();
    signInAs("amara", "company");
    expect(switchAccess("jordan")).toMatchObject({ message: "Jordan can no longer sign in" });
    expect(lastAction()).toMatchObject({ action: "Deactivated Jordan Pike", companyId: "a", actor: "Company admin" });
    // The way it is in another browser, still signed in as Jordan.
    localStorage.setItem("workwell:session", JSON.stringify(session));
    useSessionStore.setState({ session });
    checkSessionNow();
    expect(useSessionStore.getState().session).toBeNull();
    expect(useAuthStore.getState().ending?.error?.message).toContain("deactivated");
  });
  it("refuses to deactivate yourself", () => {
    expect(switchAccess("amara")).toMatchObject({ message: "You can’t deactivate yourself" });
  });
  it("records role changes apart from other edits", () => {
    const { firstName, lastName, email, employeeId, department, team } = personIn(getData(), "jordan");
    const jordan = { firstName, lastName, email, employeeId, department, team };
    editPerson("jordan", { ...jordan, roles: ["employee"] });
    expect(lastAction()?.action).toBe("Edited Jordan Pike");
    editPerson("jordan", { ...jordan, roles: ["employee", "coach"] });
    expect(lastAction()?.action).toBe("Changed roles for Jordan Pike");
  });
  it("checks rows again when importing", () => {
    const csv = "first_name,last_name,email\nKim,Lee,kim.lee@redgum.example\nAda,Roe,ada@redgum.example";
    expect(checkRows(csv)).toMatchObject({ rows: [{ problem: null }, { problem: null }] });
    addPerson(kim);
    expect(importRows(csv)).toMatchObject({ message: "1 imported, 1 skipped" });
    expect(importRows(csv)).toMatchObject({ ok: false, title: "Nothing imported" });
  });
  it("says how to invite the rest of a big import", () => {
    const rows = Array.from({ length: 21 }, (_, index) => `A,B,p${index}@x.example`);
    const result = importRows(["first_name,last_name,email", ...rows].join("\n"));
    expect(result).toMatchObject({
      message: "21 imported, 0 skipped. The first 20 invitations are in the demo inbox. Use Resend for the rest.",
    });
    expect(isAppData(getData())).toBe(true);
  });
  it("never exports or shows wellness data", () => {
    const result = exportPeople();
    expect(result).toMatchObject({ ok: true, fileName: "workwell-people.csv" });
    expect(result.ok && result.content.split("\r\n")[0]).toBe(
      "\uFEFFfirst_name,last_name,email,department,employee_id,team,roles,status",
    );
  });
});

describe("challenges", () => {
  it("publishes to this company and tells its employees", () => {
    expect(saveChallenge(null, walk).ok).toBe(true);
    const [challenge] = getData().challenges;
    expect(challenge).toMatchObject({ scope: "a", published: true, goalDays: null });
    expect(getData().notifications["profile-a"]?.[0]?.title).toBe("New challenge: Walk it off");
    expect(getData().notifications["profile-b"]?.[0]?.title).not.toBe("New challenge: Walk it off");
    const id = challenge?.id ?? "";
    switchPublished(id);
    expect(lastAction()?.action).toBe("Hid challenge “Walk it off”");
    deleteChallenge(id);
    expect(getData().challenges.some((item) => item.id === id)).toBe(false);
  });
  it.each([
    [{ title: " " }, "Add a title"],
    [{ endDay: "2026-12-28" }, "The end date needs to be on or after the start"],
    [{ startDay: "12026-12-28", endDay: "12026-12-29" }, "The end date needs to be on or after the start"],
    [{ type: "goal" as const, endDay: "2026-12-30" }, "The goal can’t be more days than the challenge runs"],
    [{ type: "company" as const }, "Your account doesn’t have permission to do that"],
  ])("refuses %j", (change, message) => {
    expect(saveChallenge(null, { ...walk, ...change })).toMatchObject({ ok: false, message });
  });
  it("tells nobody about one that has ended", () => {
    const before = getData().notifications["profile-a"];
    saveChallenge(null, { ...walk, startDay: "2026-12-01", endDay: "2026-12-02" });
    expect(getData().notifications["profile-a"]).toEqual(before);
  });
  it("gives a Platform admin company averages, for everyone", () => {
    signInAs("lin", "super");
    expect(saveChallenge(null, { ...walk, type: "company" }).ok).toBe(true);
    expect(getData().challenges[0]?.scope).toBe("all");
    expect(lastAction()).toMatchObject({ companyId: null, actor: "Platform admin" });
  });
});

describe("documents", () => {
  const file = (text: string) => new File([text], "map.txt", { type: "text/plain" });
  it("keeps the file, replaces it, and removes it with the document", async () => {
    expect((await saveDocument(null, { ...map, body: "", file: file("one") })).ok).toBe(true);
    const added = getData().documents.at(-1);
    const first = added?.file?.fileId ?? "";
    expect(added).toMatchObject({ scope: "a", opens: 0, file: { name: "map.txt", mimeType: "text/plain" } });
    expect(await repository.getFile(first)).not.toBeNull();
    const id = added?.id ?? "";
    // Saving without choosing a file again keeps the one it has.
    expect((await saveDocument(id, { ...map, body: "" })).ok).toBe(true);
    expect(getData().documents.at(-1)?.file?.fileId).toBe(first);
    await saveDocument(id, { ...map, file: file("two") });
    expect(await repository.getFile(first)).toBeNull();
    const second = getData().documents.at(-1)?.file?.fileId ?? "";
    await removeDocument(id);
    expect(await repository.getFile(second)).toBeNull();
    expect(lastAction()?.action).toBe("Removed document “Site map”");
  });
  it("stores nothing when the person signs out while the file is being saved", async () => {
    const saving = saveDocument(null, { ...map, file: file("one") });
    closeSession();
    expect(await saving).toMatchObject({ ok: false, title: "Not allowed" });
    expect(getData().documents).toHaveLength(4);
  });
});

describe("branding, reports and announcements", () => {
  it("saves full colour codes, and refuses bad ones and used names", () => {
    expect(saveBranding({ ...brand, primary: "green" })).toMatchObject({ field: "primary", title: "Branding not saved" });
    expect(saveBranding({ ...brand, name: "harbourline health" })).toMatchObject({ field: "name" });
    expect(saveBranding(brand).ok).toBe(true);
    expect(companyIn(getData(), "a")).toMatchObject({ name: "Red Gum", primaryColor: "#123456", highlightColor: "#AABBCC" });
  });
  it("hides departments under the new minimum from the export", () => {
    setMinGroupSize(25);
    const result = exportReport(6);
    expect(result.ok && result.content).toContain("Maintenance,Hidden: small group");
    expect(lastAction()?.action).toBe("Exported a report");
  });
  it("needs a title and a message", () => {
    expect(sendAnnouncement({ title: "", body: "x" })).toMatchObject({ field: "title" });
    expect(sendAnnouncement({ title: "x", body: " " })).toMatchObject({ field: "body" });
    expect(sendAnnouncement({ title: "Hi", body: "All" })).toMatchObject({ recipients: 2 });
  });
});
