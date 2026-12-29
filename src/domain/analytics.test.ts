import { describe, expect, it } from "vitest";
import { companyIn, personIn, seed, withCompany, workout } from "@/test/fixtures";
import {
  activationRate,
  activePeople,
  changeBetween,
  departmentFigures,
  engagementReport,
  LAST_MONTH,
  monthIndexOf,
  monthKeyOf,
  participation,
  platformReport,
  reportMonthOf,
  type Period,
} from "./analytics";
import { emptyProfile } from "./profiles";
import { toLocalTime } from "./time";
import type { AppData, Person } from "./types";

const data = seed();
const report = (from: AppData, companyId: string, period: Period = 6, to = LAST_MONTH) =>
  engagementReport(from, companyIn(from, companyId), to, period);
const added = (id: string, change: Partial<Person> = {}): Person => ({
  ...personIn(data, "jordan"),
  id,
  email: `${id}@x.example`,
  isDemo: false,
  addedInApp: true,
  profileId: null,
  ...change,
});
const withPeople = (...people: Person[]): AppData => ({ ...data, people: [...data.people, ...people] });

describe("months", () => {
  it("numbers them from January 2025", () => {
    expect(monthIndexOf("2025-01")).toBe(0);
    expect(monthIndexOf("2026-12")).toBe(23);
    expect(monthKeyOf(23)).toBe("2026-12");
  });
  it("uses the local month and stops at December 2026", () => {
    expect(reportMonthOf(toLocalTime("2026-11-30T14:30:00Z", "Brisbane"))).toBe(23);
    expect(reportMonthOf(toLocalTime("2026-11-30T14:30:00Z", "Perth"))).toBe(22);
    expect(reportMonthOf(toLocalTime("2027-05-01T00:00:00Z", "Brisbane"))).toBe(23);
  });
});

describe("Red Gum in December 2026", () => {
  const redGum = report(data, "a");
  it("shows 172 people across 3 departments, with Safety hidden", () => {
    expect(redGum.months.at(-1)?.people).toBe(172);
    expect(redGum.departments.filter((row) => !row.hidden)).toHaveLength(3);
    expect(redGum.departments.at(-1)).toEqual({ name: "Safety", hidden: true });
  });
  it("matches the sample figures in the last month", () => {
    expect(departmentFigures(data, companyIn(data, "a"), "Warehouse", LAST_MONTH)).toEqual({
      people: 86,
      activated: 71,
      active: 58,
      workout: 44,
      challenge: 33,
      community: 24,
      documents: 37,
    });
  });
  it("never has more active than activated, or activated than people", () => {
    for (const month of [...redGum.months, ...(redGum.previous ?? [])]) {
      if (!month) throw new Error("a month is missing");
      expect(month.activated).toBeLessThanOrEqual(month.people);
      expect(month.active).toBeLessThanOrEqual(month.activated);
      expect(Math.max(month.workout, month.challenge, month.community, month.documents)).toBeLessThanOrEqual(month.active);
    }
  });
});

describe("hiding small groups", () => {
  it("hides a department that was small in any month shown, or in the comparison", () => {
    // Red Gum's Maintenance has 22 people now, and fewer in every earlier month.
    const strict = report(withCompany(data, "a", { minGroupSize: 20 }), "a", 6);
    expect(strict.departments.find(({ name }) => name === "Maintenance")).toEqual({ name: "Maintenance", hidden: true });
    expect(strict.months.at(-1)?.people).toBe(150);
  });
  it("shows nothing at all when every department is small", () => {
    const pelican = report(withCompany(data, "d", { minGroupSize: 25 }), "d", 3);
    expect(pelican.departments.every((row) => row.hidden)).toBe(true);
    expect(pelican.months).toEqual([null, null, null]);
  });
  it("treats people without a department as a group of their own", () => {
    const few = report(withPeople(added("n1", { department: "" })), "a");
    expect(few.departments.at(-1)).toEqual({ name: "No department", hidden: true });
    const many = report(withPeople(...Array.from({ length: 10 }, (_, i) => added(`n${i}`, { department: "" }))), "a");
    expect(many.departments.at(-1)).toMatchObject({ name: "No department", hidden: false, people: 10 });
    expect(many.months.at(-1)?.people).toBe(182);
    expect(many.months.at(-2)?.people).toBe(report(data, "a").months.at(-2)?.people);
  });
});

describe("the comparison period", () => {
  it("needs the company to have joined for all of it", () => {
    expect(report(data, "a", 6).previous).toHaveLength(6);
    expect(report(data, "b", 6).previous).toHaveLength(6);
    expect(report(data, "b", 12).previous).toBeNull();
    expect(report(data, "d", 3).previous).toBeNull();
  });
  it("has no figures before the company joined", () => {
    expect(report(data, "d", 6).months.map((month) => month !== null)).toEqual([false, true, true, true, true, true]);
  });
});

describe("people added in the app", () => {
  it("count live in the current month only", () => {
    const profile = { ...emptyProfile("p", "Mei", { timeZone: "Brisbane" }), workoutLog: [workout()] };
    const live: AppData = {
      ...withPeople(
        added("mei", { profileId: "p" }),
        added("quiet"),
        added("invited", { status: "Invited" }),
        added("gone", { status: "Deactivated" }),
      ),
      profiles: { ...data.profiles, p: profile },
    };
    const before = report(data, "a").months.at(-1);
    expect(report(live, "a").months.at(-1)).toMatchObject({
      people: (before?.people ?? 0) + 3,
      activated: (before?.activated ?? 0) + 2,
      active: (before?.active ?? 0) + 1,
      workout: (before?.workout ?? 0) + 1,
      challenge: before?.challenge,
    });
    const lastMonth = { ...profile, workoutLog: [workout({ wellnessDay: "2026-11-30" })] };
    expect(report({ ...live, profiles: { ...data.profiles, p: lastMonth } }, "a").months.at(-1)?.active).toBe(before?.active);
  });
  it("still report for a company that joins after December 2026", () => {
    const people = Array.from({ length: 12 }, (_, index) => added(`e${index}`, { companyId: "e", department: "Yard" }));
    const company = { ...companyIn(data, "a"), id: "e", joinedMonth: "2027-02", sampleDepartments: [] };
    const later = { ...withPeople(...people), companies: [...data.companies, company] };
    expect(report(later, "e", 3).months.at(-1)?.people).toBe(12);
  });
});

describe("the platform overview", () => {
  const overview = platformReport(data, LAST_MONTH, 6);
  it("counts everyone as employees, and leaves small groups out of active users", () => {
    const latest = overview.months.at(-1);
    const everyone = data.companies.flatMap((company) => company.sampleDepartments).reduce((sum, d) => sum + d.people, 0);
    expect(latest).toMatchObject({ companies: 4, employees: everyone, activeUsers: 293 });
    expect(latest?.reportablePeople).toBeLessThan(everyone);
  });
  it("counts new companies in the month they joined", () => {
    expect(overview.months.map((month) => month.companiesAdded)).toEqual([0, 1, 0, 0, 0, 0]);
  });
  it("compares only when a company had joined for all of the earlier period", () => {
    expect(overview.previous).toHaveLength(6);
    expect(platformReport(data, LAST_MONTH, 12).previous).toBeNull();
  });
  it("gives a hidden company a name, and says only whether it has anybody", () => {
    const hidden = platformReport(withCompany(data, "d", { minGroupSize: 25 }), LAST_MONTH, 3);
    expect(hidden.companies.at(-1)).toEqual({ id: "d", name: "Pelican Bay Foods", hidden: true, empty: false });
    const nobody = platformReport(withCompany(data, "d", { sampleDepartments: [] }), LAST_MONTH, 3);
    expect(nobody.companies.at(-1)).toMatchObject({ hidden: true, empty: true });
  });
});

describe("KPI cards", () => {
  const month = { people: 100, activated: 80, active: 50, workout: 40, challenge: 20, community: 0, documents: 0 };
  const months = [null, { ...month, active: 30, workout: 20 }, month];
  it("follows the definitions", () => {
    expect(activationRate(months)).toBe(80);
    expect(activePeople(months)).toBe(40);
    expect(participation(months, "workout")).toBe(30);
    expect(activationRate([null])).toBeNull();
    expect(activePeople([])).toBeNull();
  });
  it("changes rates in points and counts in percent", () => {
    expect(changeBetween(30, 20, "rate")).toBe(10);
    expect(changeBetween(30, 20, "count")).toBe(50);
    expect(changeBetween(30, null, "count")).toBeNull();
    expect(changeBetween(30, 0, "count")).toBeNull();
  });
});
