import { describe, expect, it } from "vitest";
import { companyIn, NOW, personIn, seed, withPerson } from "@/test/fixtures";
import { notifyEmployees, sendAnnouncement } from "./broadcast";
import { addGroup, checkGroupName, deleteGroup, groupsOf, renameGroup } from "./groups";
import {
  checkPerson,
  importPeople,
  invitePerson,
  rolesFrom,
  searchPeople,
  sendInvitation,
  switchDeactivated,
  type PersonDetails,
} from "./people";
import { findPasswordLink } from "./passwordLinks";
import { checkPeopleCsv } from "./peopleImport";
import { engagementReport, LAST_MONTH } from "./analytics";
import { changeText, monthName, reportTable } from "./reportText";
import { dayIn, formatFullDay, isDay } from "./time";

const data = seed();
const kim: PersonDetails = {
  firstName: "Kim",
  lastName: "Lee",
  email: "kim.lee@redgum.example",
  employeeId: "",
  department: "Warehouse",
  team: "",
  roles: ["employee"],
};
const check = (change: Partial<PersonDetails>, person = null as ReturnType<typeof personIn> | null) =>
  checkPerson(data.people, "amara", person, { ...kim, ...change });

describe("a person’s details", () => {
  it.each([
    [{ firstName: "" }, "Enter a first and last name", "firstName"],
    [{ lastName: "" }, "Enter a first and last name", "lastName"],
    [{ email: "kim@redgum" }, "Enter a valid work email", "email"],
    [{ roles: [] }, "Choose at least one role", undefined],
    [{ email: "TESS.nguyen@harbourline.example" }, "Someone already uses that email", "email"],
  ])("refuses %j", (change, message, field) => {
    const tess = personIn(data, "tess").email.toUpperCase();
    const input = "email" in change && change.email?.startsWith("TESS") ? { email: tess } : change;
    expect(check(input)).toMatchObject({ ok: false, message, ...(field && { field }) });
  });
  it("lets someone keep their own email, but not lose their own admin role", () => {
    const amara = personIn(data, "amara");
    expect(check({ email: amara.email, roles: amara.roles }, amara).ok).toBe(true);
    expect(check({ email: amara.email }, amara)).toMatchObject({ message: "You can’t remove your own admin role" });
  });
  it("never gives the Platform admin role, and never takes it away", () => {
    expect(check({ roles: ["super"] })).toMatchObject({ title: "Not allowed" });
    expect(rolesFrom(["coach", "employee", "super"], null)).toEqual(["employee", "coach"]);
    expect(rolesFrom(["coach"], personIn(data, "lin"))).toEqual(["coach", "super"]);
  });
});

describe("invitations", () => {
  it("adds an Invited person whose link works until a new one replaces it", () => {
    const invited = invitePerson(data, NOW, "a", kim);
    const person = invited.people.at(-1);
    if (!person) throw new Error("Nobody was added");
    expect(person).toMatchObject({ companyId: "a", status: "Invited", addedInApp: true });
    const first = invited.demoInbox[0]?.id ?? "";
    expect(findPasswordLink(invited, first)?.person.id).toBe(person.id);
    const again = sendInvitation(invited, NOW, person);
    expect(findPasswordLink(again, first)).toBeNull();
    expect(findPasswordLink(again, again.demoInbox[0]?.id ?? "")?.person.id).toBe(person.id);
  });
  it("imports 500 rows, adds new teams, and invites the first 20", () => {
    const lines = Array.from({ length: 500 }, (_, index) => `First${index},Last,p${index}@x.example,Warehouse,Team ${index % 3}`);
    const csv = ["first_name,last_name,email,department,team", ...lines].join("\n");
    const checked = checkPeopleCsv(csv, data.people, "a");
    if (!checked.ok) throw new Error(checked.message);
    const next = importPeople(data, NOW, "a", checked.rows);
    expect(next.people).toHaveLength(data.people.length + 500);
    expect(new Set(next.people.map((person) => person.id)).size).toBe(next.people.length);
    expect(companyIn(next, "a").teams).toEqual(["Team 0", "Team 1", "Team 2"]);
    expect(next.demoInbox).toHaveLength(data.demoInbox.length + 20);
  });
});

describe("deactivating", () => {
  it("raises the session version, and reactivating depends on having a way to sign in", () => {
    const off = switchDeactivated(data, personIn(data, "jordan"));
    expect(personIn(off, "jordan")).toMatchObject({ status: "Deactivated", sessionVersion: 2 });
    expect(personIn(switchDeactivated(off, personIn(off, "jordan")), "jordan").status).toBe("Active");
    const never = withPerson(off, "jordan", { isDemo: false });
    expect(personIn(switchDeactivated(never, personIn(never, "jordan")), "jordan").status).toBe("Invited");
  });
});

it("searches names, emails, departments, teams and IDs", () => {
  const people = data.people.filter((person) => person.companyId === "a");
  expect(searchPeople(people, " jordan PIKE ", "").map((person) => person.id)).toEqual(["jordan"]);
  expect(searchPeople(people, "linehaul", "").map((person) => person.id)).toEqual(["amara"]);
  expect(searchPeople(people, "", "Invited").map((person) => person.id)).toEqual(["luca"]);
});

describe("groups", () => {
  const redGum = companyIn(data, "a");
  it("counts people, and only empty ones added here can be deleted", () => {
    const next = addGroup(data, "a", "department", "Dispatch");
    const groups = groupsOf(next, companyIn(next, "a"), "department");
    expect(groups.find((group) => group.name === "Warehouse")).toEqual({ name: "Warehouse", people: 1, canDelete: false });
    expect(groups.find((group) => group.name === "Dispatch")?.canDelete).toBe(true);
    const used = withPerson(next, "jordan", { department: "Dispatch" });
    expect(groupsOf(used, companyIn(used, "a"), "department").find((group) => group.name === "Dispatch")?.canDelete).toBe(false);
    const gone = deleteGroup(next, "a", "department", "Dispatch");
    expect(companyIn(gone, "a").extraDepartments).toEqual([]);
  });
  it("refuses an empty or used name, across departments and teams", () => {
    expect(checkGroupName(data, redGum, " ")).toMatchObject({ message: "Enter a name" });
    expect(checkGroupName(data, redGum, "warehouse")).toMatchObject({ message: "That name is already used" });
    expect(checkGroupName(data, redGum, "WAREHOUSE", "Warehouse").ok).toBe(true);
    const next = addGroup(data, "a", "team", "Night crew");
    expect(checkGroupName(next, companyIn(next, "a"), "Night crew").ok).toBe(false);
  });
  it("renames people, documents and report figures in that company only", () => {
    const documents = data.documents.map((item) => ({ ...item, audience: "Warehouse" }));
    const start = withPerson({ ...data, documents }, "tess", { department: "Warehouse" });
    const next = renameGroup(start, "a", "department", "Warehouse", "Depot");
    expect(personIn(next, "jordan").department).toBe("Depot");
    expect(personIn(next, "tess").department).toBe("Warehouse");
    expect(next.documents.map((item) => item.audience)).toEqual(["Warehouse", "Warehouse", "Depot", "Warehouse"]);
    expect(engagementReport(next, companyIn(next, "a"), LAST_MONTH, 6).departments[0]).toMatchObject({ name: "Depot", people: 86 });
  });
});

describe("telling every employee", () => {
  const message = { category: "news", title: "Hi", body: "All", linkTo: null } as const;
  it("reaches active employees of that company, and gives a first profile to those without one", () => {
    const { data: sent, recipients } = sendAnnouncement(data, "a", NOW, { title: "Hi", body: "All" });
    expect(recipients).toBe(2); // Jordan and Amara. Luca is only invited, and Priya isn't an employee.
    expect(sent.notifications["profile-a"]?.[0]).toMatchObject({ title: "Hi", category: "news" });
    const amara = personIn(sent, "amara").profileId ?? "";
    expect(sent.notifications[amara]?.[0]?.title).toBe("Hi");
    expect(sent.notifications["profile-b"]).toEqual(data.notifications["profile-b"]);
    expect(sent.announcements[0]).toMatchObject({ scope: "a", recipients: 2 });
  });
  it("reaches every company", () => {
    const sent = notifyEmployees(data, "all", NOW, message);
    for (const id of ["profile-a", "profile-b", "profile-c", "profile-d"])
      expect(sent.notifications[id]?.[0]?.title).toBe("Hi");
  });
});

describe("report words", () => {
  it("names months", () => {
    expect(monthName(0)).toBe("Jan");
    expect(monthName(23, true)).toBe("Dec 2026");
  });
  it("describes the change", () => {
    expect(changeText(80.4, 68.6, "rate", 6)).toEqual({ change: "Up 11 points", rest: "on the previous 6 months" });
    expect(changeText(50, 51, "rate", 3).change).toBe("Down 1 point");
    expect(changeText(98, 77, "count", 6).change).toBe("Up 27%");
    expect(changeText(10, 10, "count", 6).rest).toBe("Same as the previous 6 months");
    expect(changeText(10, null, "count", 12).rest).toBe("No full earlier period to compare");
  });
  it("exports a hidden department without its figures", () => {
    const table = reportTable(engagementReport(data, companyIn(data, "a"), LAST_MONTH, 3));
    expect(table[3]?.slice(0, 2)).toEqual(["Dec 2026", 172]);
    expect(table.at(-1)).toEqual(["Safety", "Hidden: small group"]);
  });
});

it("reads calendar dates", () => {
  expect(dayIn(NOW, "Brisbane")).toBe("2026-12-29");
  expect(dayIn(NOW, "Perth")).toBe("2026-12-28");
  expect(isDay("2026-12-29")).toBe(true);
  expect(isDay("12026-12-29")).toBe(false);
  expect(formatFullDay("2026-12-01")).toBe("1 Dec 2026");
});
