import { getNow } from "@/data/stores/clockStore";
import { getData } from "@/data/stores/dataStore";
import { checkBadge, createBadge, type NewBadge } from "@/domain/badges";
import { checkCompanyName, newCompany } from "@/domain/companies";
import { changeCompany } from "@/domain/groups";
import { refuse, type Result } from "@/domain/result";
import type { Badge, Id, TimeZoneName } from "@/domain/types";
import { changeAndRecord, platformWide } from "../admin";

const companies = () => platformWide("manageCompanies");
const badges = () => platformWide("manageBadges");

export function addCompany(input: { name: string; timeZone: TimeZoneName; colour: string }): Result<{ name: string }> {
  const can = companies();
  if (!can.ok) return can;
  const good = checkCompanyName(getData().companies, input.name, null, "Company not added");
  if (!good.ok) return good;
  const made = newCompany(input, getNow());
  if (!made.ok) return made;
  const { company } = made;
  changeAndRecord(can, company.id, "Created company", (data) => ({
    ...data,
    companies: [...data.companies, company],
  }));
  return { ok: true, name: company.name };
}

function findCompany(id: Id) {
  const can = companies();
  if (!can.ok) return can;
  const company = getData().companies.find((item) => item.id === id);
  return company ? { ...can, company } : refuse("That company is no longer there.", "No longer available");
}

export function editCompany(id: Id, { name: typed, timeZone }: { name: string; timeZone: TimeZoneName }): Result {
  const found = findCompany(id);
  if (!found.ok) return found;
  const name = typed.trim();
  const good = checkCompanyName(getData().companies, name, id);
  if (!good.ok) return good;
  changeAndRecord(found, id, `Edited company ${name}`, (data) =>
    changeCompany(data, id, (company) => ({ ...company, name, timeZone })),
  );
  return good;
}

/** Its employees and admins see "Access is paused" until it is reactivated. Nothing is lost. */
export function switchCompany(id: Id): Result<{ message: string }> {
  const found = findCompany(id);
  if (!found.ok) return found;
  const suspends = found.company.status === "active";
  changeAndRecord(found, id, suspends ? "Suspended company" : "Reactivated company", (data) =>
    changeCompany(data, id, (company) => ({ ...company, status: suspends ? "suspended" : "active" })),
  );
  return { ok: true, message: `${found.company.name} ${suspends ? "suspended" : "reactivated"}` };
}

export function addBadge(input: NewBadge): Result {
  const can = badges();
  if (!can.ok) return can;
  const good = checkBadge(input, getData().badges);
  if (!good.ok) return good;
  const badge = createBadge(input);
  changeAndRecord(can, "all", `Added badge “${badge.name}”`, (data) => ({ ...data, badges: [...data.badges, badge] }));
  return good;
}

/** A hidden badge can't be earned. People who already have it keep it. */
export function switchBadge(id: Id): Result<{ badge: Badge }> {
  const can = badges();
  if (!can.ok) return can;
  const badge = getData().badges.find((item) => item.id === id);
  if (!badge) return refuse("That badge is no longer there.", "No longer available");
  const visible = !badge.visible;
  changeAndRecord(can, "all", `${visible ? "Showed" : "Hid"} badge “${badge.name}”`, (data) => ({
    ...data,
    badges: data.badges.map((item) => (item.id === id ? { ...item, visible } : item)),
  }));
  return { ok: true, badge: { ...badge, visible } };
}
