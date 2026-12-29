import type { AppData, Company, DepartmentSample, Id } from "./types";

/** Months are numbered from January 2025 (0) to December 2026 (23), where the sample figures end. */
export const LAST_MONTH = 23;
export type Period = 3 | 6 | 12;

export const monthIndexOf = (yearMonth: string): number =>
  (Number(yearMonth.slice(0, 4)) - 2025) * 12 + Number(yearMonth.slice(5, 7)) - 1;
export const monthKeyOf = (month: number): string =>
  `${2025 + Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, "0")}`;
/** The latest month a report covers. `epoch` is a local reading from toLocalTime. */
export const reportMonthOf = (local: { epoch: number }): number =>
  Math.min(LAST_MONTH, Math.max(0, monthIndexOf(new Date(local.epoch).toISOString())));
const joinedMonthOf = (company: Company) => Math.min(LAST_MONTH, monthIndexOf(company.joinedMonth));

export interface Figures {
  people: number;
  activated: number;
  active: number;
  workout: number;
  challenge: number;
  community: number;
  documents: number;
}
const noFigures: Figures = {
  people: 0,
  activated: 0,
  active: 0,
  workout: 0,
  challenge: 0,
  community: 0,
  documents: 0,
};
const keys = Object.keys(noFigures) as (keyof Figures)[];
const addUp = (all: readonly Figures[]): Figures =>
  all.reduce((total, item) => {
    const next = { ...total };
    for (const key of keys) next[key] += item[key];
    return next;
  }, noFigures);

/** Sample history for a department, from the formula in DATA-AND-RULES.md section 11. */
export function sampleFigures(department: DepartmentSample, since: number, month: number): Figures {
  if (!department.people || month < since) return noFigures;
  const total = department.people;
  const x = since === LAST_MONTH ? 1 : (month - since) / (LAST_MONTH - since);
  const w = month === LAST_MONTH ? 0 : Math.sin(month * 1.7 + total) * 0.045;
  const share = (value: number, low: number) =>
    Math.min(1, Math.max(0, (value / total) * (low + (1 - low) * x) + (w * value) / total));
  const people = Math.round(total * (0.62 + 0.38 * x ** 0.8));
  const activated = Math.min(people, Math.round(people * share(department.activated, 0.5)));
  const active = Math.min(activated, Math.round(people * share(department.active, 0.55)));
  const upToActive = (value: number) => Math.min(active, Math.round(value));
  return {
    people,
    activated,
    active,
    workout: upToActive(active * (0.62 + 0.14 * x + w)),
    challenge: upToActive(people * share(department.inChallenge, 0.4)),
    community: upToActive(people * share(department.community, 0.4)),
    documents: upToActive(people * share(department.documents, 0.45)),
  };
}

const addedPeople = (data: AppData, companyId: Id) =>
  data.people.filter((person) => person.companyId === companyId && person.addedInApp && person.status !== "Deactivated");

/** People added in the app. They count live in the latest month, on top of the sample. */
function liveFigures(data: AppData, companyId: Id, department: string, month: number): Figures {
  const inMonth = (entry: { wellnessDay: string }) => entry.wellnessDay.startsWith(monthKeyOf(month));
  const counts = { ...noFigures };
  for (const person of addedPeople(data, companyId)) {
    if (person.department !== department) continue;
    counts.people++;
    if (person.status !== "Active") continue;
    counts.activated++;
    const profile = person.profileId ? data.profiles[person.profileId] : undefined;
    if (!profile) continue;
    const workout = profile.workoutLog.some(inMonth);
    const posted = data.posts.some((post) => post.profileId === profile.id);
    const opened = profile.openedDocumentIds.length > 0;
    if (workout || posted || opened || profile.foodLog.some(inMonth)) counts.active++;
    if (workout) counts.workout++;
    if (profile.joinedChallengeIds.length) counts.challenge++;
    if (posted) counts.community++;
    if (opened) counts.documents++;
  }
  return counts;
}

/** Department names, samples first. An empty name stands for people without a department. */
export const departmentsOf = (data: AppData, company: Company): string[] => [
  ...new Set([
    ...company.sampleDepartments.map((department) => department.name),
    ...company.extraDepartments,
    ...addedPeople(data, company.id).map((person) => person.department),
  ]),
];

/** `latest` is the month the report ends in, the only one that counts people added in the app. */
export function departmentFigures(data: AppData, company: Company, name: string, month: number, latest = month): Figures {
  const sample = company.sampleDepartments.find((department) => department.name === name);
  const history = sample ? sampleFigures(sample, joinedMonthOf(company), month) : noFigures;
  return month === latest ? addUp([history, liveFigures(data, company.id, name, month)]) : history;
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);

/**
 * Departments that are big enough to show: at or above the minimum in the latest month, and in every other
 * month from the start of the comparison period that has anybody in it.
 */
function reportableDepartments(data: AppData, company: Company, from: number, to: number): string[] {
  const months = range(Math.max(from, joinedMonthOf(company)), to);
  return departmentsOf(data, company).filter((name) =>
    months.every((month) => {
      const { people } = departmentFigures(data, company, name, month, to);
      return people >= company.minGroupSize || (people === 0 && month !== to);
    }),
  );
}

export interface MonthFigures extends Figures {
  month: number;
}
export type DepartmentRow = { name: string; hidden: true } | ({ name: string; hidden: false } & Figures);
export interface EngagementReport {
  from: number;
  to: number;
  minGroupSize: number;
  /** Null for months before the company joined, or when every department is hidden. */
  months: (MonthFigures | null)[];
  /** The same number of months just before. Null when the company hadn't joined for all of them. */
  previous: (MonthFigures | null)[] | null;
  /** The latest month. Hidden departments carry a name and nothing else. */
  departments: DepartmentRow[];
}

export function engagementReport(data: AppData, company: Company, to: number, period: Period): EngagementReport {
  const from = to - period + 1;
  const shown = reportableDepartments(data, company, from - period, to);
  const joined = joinedMonthOf(company);
  const total = (month: number): MonthFigures | null =>
    month < joined || !shown.length
      ? null
      : { month, ...addUp(shown.map((name) => departmentFigures(data, company, name, month, to))) };
  return {
    from,
    to,
    minGroupSize: company.minGroupSize,
    months: range(from, to).map(total),
    previous: from - period >= joined ? range(from - period, from - 1).map(total) : null,
    departments: departmentsOf(data, company).map((name) => {
      const label = name || "No department";
      return shown.includes(name)
        ? { name: label, hidden: false, ...departmentFigures(data, company, name, to) }
        : { name: label, hidden: true };
    }),
  };
}

export interface PlatformMonth {
  month: number;
  companies: number;
  companiesAdded: number;
  /** Everyone, small groups included. */
  employees: number;
  /** People and active people in departments big enough to show. */
  reportablePeople: number;
  activeUsers: number;
}
/** A hidden company says only whether it has anybody yet. */
export type CompanyRow = { id: Id; name: string; hidden: true; empty: boolean } | ({ id: Id; name: string; hidden: false } & Figures);
export interface PlatformReport {
  from: number;
  to: number;
  months: PlatformMonth[];
  /** Null when nobody had joined for part of that time. */
  previous: PlatformMonth[] | null;
  companies: CompanyRow[];
}

export function platformReport(data: AppData, to: number, period: Period): PlatformReport {
  const from = to - period + 1;
  const all = data.companies.map((company) => ({
    company,
    joined: joinedMonthOf(company),
    departments: departmentsOf(data, company),
    shown: reportableDepartments(data, company, from - period, to),
  }));
  const total = (month: number): PlatformMonth => {
    const present = all.filter(({ joined }) => joined <= month);
    const figures = (pick: "departments" | "shown") =>
      addUp(
        present.flatMap((item) => item[pick].map((name) => departmentFigures(data, item.company, name, month, to))),
      );
    const reportable = figures("shown");
    return {
      month,
      companies: present.length,
      companiesAdded: all.filter(({ joined }) => joined === month).length,
      employees: figures("departments").people,
      reportablePeople: reportable.people,
      activeUsers: reportable.active,
    };
  };
  const firstJoined = Math.min(...all.map(({ joined }) => joined));
  return {
    from,
    to,
    months: range(from, to).map(total),
    previous: from - period >= firstJoined ? range(from - period, from - 1).map(total) : null,
    companies: all.map(({ company: { id, name }, company, departments, shown }) =>
      shown.length
        ? { id, name, hidden: false, ...addUp(shown.map((item) => departmentFigures(data, company, item, to))) }
        : {
            id,
            name,
            hidden: true,
            empty: departments.every((item) => departmentFigures(data, company, item, to).people === 0),
          },
    ),
  };
}

/* The numbers on the KPI cards */

const percent = (part: number, whole: number): number | null => (whole ? (part / whole) * 100 : null);
const average = (values: readonly (number | null)[]): number | null => {
  const known = values.filter((value) => value !== null);
  return known.length ? known.reduce((sum, value) => sum + value, 0) / known.length : null;
};
const known = (months: readonly (Figures | null)[]) => months.filter((month) => month !== null);

/** Activated people as a share of everyone, at the end of the period. */
export const activationRate = (months: readonly (Figures | null)[]): number | null => {
  const last = months.at(-1);
  return last ? percent(last.activated, last.people) : null;
};
/** The monthly average. */
export const activePeople = (months: readonly (Figures | null)[]): number | null =>
  average(known(months).map((month) => month.active));
/** The average monthly share of people. */
export const participation = (months: readonly (Figures | null)[], key: "workout" | "challenge"): number | null =>
  average(known(months).map((month) => percent(month[key], month.people)));

/** Rates change in points, counts in percent. Null when there is nothing to compare. */
export function changeBetween(now: number | null, before: number | null, kind: "rate" | "count"): number | null {
  if (now === null || before === null) return null;
  return kind === "rate" ? now - before : before ? ((now - before) / before) * 100 : null;
}
