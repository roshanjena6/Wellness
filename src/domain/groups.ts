import { departmentsOf } from "./analytics";
import { refuse, type Result } from "./result";
import type { AppData, Company, Id } from "./types";

export type GroupKind = "department" | "team";

export const peopleOf = (data: Pick<AppData, "people">, companyId: Id) =>
  data.people.filter((person) => person.companyId === companyId);

/** Every department or team in use. Includes those of deactivated people, so their record still shows one. */
export function groupNames(data: AppData, company: Company, kind: GroupKind): string[] {
  const listed = kind === "department" ? departmentsOf(data, company) : company.teams;
  return [...new Set([...listed, ...peopleOf(data, company.id).map((person) => person[kind])])].filter(Boolean);
}

export interface Group {
  name: string;
  people: number;
  canDelete: boolean;
}
/** Only empty groups that were added in the app can be deleted. */
export function groupsOf(data: AppData, company: Company, kind: GroupKind): Group[] {
  const added = kind === "department" ? company.extraDepartments : company.teams;
  const isSample = (name: string) =>
    kind === "department" && company.sampleDepartments.some((department) => department.name === name);
  const people = peopleOf(data, company.id);
  return groupNames(data, company, kind).map((name) => {
    const count = people.filter((person) => person[kind] === name).length;
    return { name, people: count, canDelete: count === 0 && added.includes(name) && !isSample(name) };
  });
}

/** Documents are shared by group name alone, so a department and a team can't have the same one. */
export function checkGroupName(data: AppData, company: Company, name: string, old?: string): Result {
  if (!name.trim()) return refuse("Enter a name", undefined, "name");
  const isTaken = (["department", "team"] as const)
    .flatMap((kind) => groupNames(data, company, kind))
    .some((item) => item !== old && item.toLowerCase() === name.trim().toLowerCase());
  return isTaken ? refuse("That name is already used", undefined, "name") : { ok: true };
}

export const changeCompany = (data: AppData, id: Id, change: (company: Company) => Company): AppData => ({
  ...data,
  companies: data.companies.map((company) => (company.id === id ? change(company) : company)),
});

const listOf = { department: "extraDepartments", team: "teams" } as const;

export const addGroup = (data: AppData, companyId: Id, kind: GroupKind, name: string): AppData =>
  changeCompany(data, companyId, (company) => ({ ...company, [listOf[kind]]: [...company[listOf[kind]], name] }));

export const deleteGroup = (data: AppData, companyId: Id, kind: GroupKind, name: string): AppData =>
  changeCompany(data, companyId, (company) => ({
    ...company,
    [listOf[kind]]: company[listOf[kind]].filter((item) => item !== name),
  }));

/** Moves the people and documents along with the name. */
export function renameGroup(data: AppData, companyId: Id, kind: GroupKind, old: string, name: string): AppData {
  const renamed = changeCompany(data, companyId, (company) => ({
    ...company,
    [listOf[kind]]: company[listOf[kind]].map((item) => (item === old ? name : item)),
    sampleDepartments: company.sampleDepartments.map((department) =>
      kind === "department" && department.name === old ? { ...department, name } : department,
    ),
  }));
  return {
    ...renamed,
    people: data.people.map((person) =>
      person.companyId === companyId && person[kind] === old ? { ...person, [kind]: name } : person,
    ),
    documents: data.documents.map((document) =>
      document.scope === companyId && document.audience === old ? { ...document, audience: name } : document,
    ),
  };
}
