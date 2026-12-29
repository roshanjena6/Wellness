import { describe, expect, it } from "vitest";
import { companyIn, personIn, seed, withCompany } from "@/test/fixtures";
import {
  authorise,
  canDo,
  checkDeactivation,
  checkRoles,
  companiesFor,
  type Action,
  type Viewer,
} from "./permissions";
import type { Role } from "./types";

const data = seed();
const { companies } = data;
const as = (id: string, role: Role, companyId = personIn(data, id).companyId ?? "a"): Viewer => ({
  person: personIn(data, id),
  role,
  companyId,
});
const allowed = (viewer: Viewer | null, action: Action, target?: string) =>
  authorise(viewer, action, companies, target).ok;

describe("who can do what", () => {
  const table: [Action, Role[]][] = [
    ["logFoodAndWorkouts", ["employee"]],
    ["changeOwnWellness", ["employee"]],
    ["joinChallenges", ["employee"]],
    ["useCommunity", ["employee"]],
    ["openDocuments", ["employee"]],
    ["managePeople", ["company", "super"]],
    ["manageGroups", ["company"]],
    ["viewReports", ["company"]],
    ["changeBranding", ["company"]],
    ["manageChallenges", ["company", "super"]],
    ["manageDocuments", ["company", "super"]],
    ["sendAnnouncements", ["company", "super"]],
    ["manageBadges", ["super"]],
    ["manageContent", ["coach"]],
    ["manageCompanies", ["super"]],
    ["viewOverview", ["super"]],
    ["moderateCommunity", ["super"]],
    ["viewAudit", ["company", "super"]],
    ["useOwnAccount", ["employee", "company", "coach", "super"]],
  ];
  it.each(table)("%s", (action, roles) => {
    const all: Role[] = ["employee", "company", "coach", "super"];
    expect(all.filter((role) => canDo(role, action))).toEqual(roles);
  });
});

describe("authorise", () => {
  it("refuses with the standard message", () => {
    expect(authorise(null, "managePeople", companies)).toEqual({
      ok: false,
      title: "Not allowed",
      message: "Your account doesn’t have permission to do that",
    });
  });
  it("refuses a role the person doesn’t have", () => {
    expect(allowed(as("jordan", "super"), "manageCompanies")).toBe(false);
    expect(allowed(as("jordan", "company"), "managePeople", "a")).toBe(false);
  });
  it("keeps company admins to their own company", () => {
    expect(allowed(as("amara", "company"), "managePeople", "a")).toBe(true);
    expect(allowed(as("amara", "company"), "managePeople", "b")).toBe(false);
    expect(allowed(as("amara", "company", "b"), "managePeople", "b")).toBe(false);
    expect(allowed(as("amara", "company"), "manageChallenges", "all")).toBe(false);
  });
  it("lets platform admins manage people anywhere, but publish only to everyone", () => {
    expect(allowed(as("lin", "super"), "managePeople", "c")).toBe(true);
    expect(allowed(as("lin", "super"), "managePeople", "nowhere")).toBe(false);
    expect(allowed(as("lin", "super"), "manageDocuments", "all")).toBe(true);
    expect(allowed(as("lin", "super"), "manageDocuments", "a")).toBe(false);
  });
  it("lets the reviewer use every company", () => {
    expect(allowed(as("rev", "company", "d"), "changeBranding", "d")).toBe(true);
  });
  it("refuses people who aren’t active", () => {
    const viewer = as("amara", "company");
    const left: Viewer = { ...viewer, person: { ...viewer.person, status: "Deactivated" } };
    expect(allowed(left, "managePeople", "a")).toBe(false);
  });
  it("pauses a suspended company, except for the person’s own account", () => {
    const paused = withCompany(data, "a", { status: "suspended" }).companies;
    expect(authorise(as("jordan", "employee"), "logFoodAndWorkouts", paused).ok).toBe(false);
    expect(authorise(as("jordan", "employee"), "useOwnAccount", paused).ok).toBe(true);
    expect(authorise(as("lin", "super"), "manageCompanies", paused, "a").ok).toBe(true);
  });
});

it("lists only the companies a person may use", () => {
  const names = (id: string, role: Role) => companiesFor(personIn(data, id), role, companies).map(({ id: key }) => key);
  expect(names("jordan", "employee")).toEqual(["a"]);
  expect(names("jordan", "super")).toEqual(["a"]);
  expect(names("lin", "super")).toEqual(["a", "b", "c", "d"]);
  expect(names("rev", "employee")).toEqual(["a", "b", "c", "d"]);
  expect(companyIn(data, "a").name).toBe("Red Gum Logistics");
});

describe("giving roles", () => {
  const amara = personIn(data, "amara");
  it("never gives Platform admin", () => {
    expect(checkRoles("lin", amara, ["employee", "super"]).ok).toBe(false);
    expect(checkRoles("lin", null, ["super"]).ok).toBe(false);
  });
  it("lets someone who has Platform admin keep it", () => {
    expect(checkRoles("rev", personIn(data, "lin"), ["super", "employee"]).ok).toBe(true);
  });
  it("needs a role, and keeps your own admin role", () => {
    expect(checkRoles("lin", amara, [])).toMatchObject({ message: "Choose at least one role" });
    expect(checkRoles("amara", amara, ["employee"])).toMatchObject({ message: "You can’t remove your own admin role" });
    expect(checkRoles("priya", amara, ["employee"]).ok).toBe(true);
  });
  it("doesn’t let people deactivate themselves", () => {
    expect(checkDeactivation("amara", "amara").ok).toBe(false);
    expect(checkDeactivation("amara", "jordan").ok).toBe(true);
  });
});
