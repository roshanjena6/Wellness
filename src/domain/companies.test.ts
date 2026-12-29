import { describe, expect, it } from "vitest";
import { NOW, seed } from "@/test/fixtures";
import { departmentsOf, engagementReport, LAST_MONTH, platformReport } from "./analytics";
import { checkCompanyName, newCompany } from "./companies";

const acme = { name: " Acme ", timeZone: "Perth", colour: "abc" } as const;
const made = (now = NOW) => {
  const result = newCompany(acme, now);
  if (!result.ok) throw new Error(result.message);
  return result.company;
};

describe("checkCompanyName", () => {
  const { companies } = seed();
  it("needs a name nobody else has, whatever the capitals", () => {
    expect(checkCompanyName(companies, " ", null)).toMatchObject({ message: "Enter a name" });
    expect(checkCompanyName(companies, " red gum LOGISTICS ", null)).toMatchObject({
      message: "A company with that name already exists",
    });
    expect(checkCompanyName(companies, "Acme", null).ok).toBe(true);
  });
  it("lets a company keep its own name", () => {
    expect(checkCompanyName(companies, "Red Gum Logistics", "a").ok).toBe(true);
    expect(checkCompanyName(companies, "Red Gum Logistics", "b").ok).toBe(false);
  });
});

describe("newCompany", () => {
  it("starts empty, with its colour in full and the month it joined", () => {
    expect(made()).toMatchObject({
      name: "Acme",
      primaryColor: "#AABBCC",
      joinedMonth: "2026-12",
      status: "active",
      sampleDepartments: [],
      extraDepartments: [],
      teams: [],
      sampleProfileId: null,
      logo: null,
    });
  });
  it("refuses something that isn’t a colour", () => {
    expect(newCompany({ ...acme, colour: "green" }, NOW)).toMatchObject({ field: "colour", title: "Company not added" });
  });
  it("counts as a company, with no people or history of its own", () => {
    const data = seed();
    const company = made();
    const before = platformReport(data, LAST_MONTH, 6);
    const after = platformReport({ ...data, companies: [...data.companies, company] }, LAST_MONTH, 6);
    expect(after.months.at(-1)).toEqual({
      ...before.months.at(-1),
      companies: 5,
      companiesAdded: 1,
    });
    expect(after.companies.at(-1)).toEqual({ id: company.id, name: "Acme", hidden: true, empty: true });
    expect(departmentsOf(data, company)).toEqual([]);
    const report = engagementReport(data, company, LAST_MONTH, 6);
    expect(report.months.every((month) => month === null)).toBe(true);
    expect(report.departments).toEqual([]);
  });
});
