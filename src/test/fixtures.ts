import { loadSeed } from "@/data/seed";
import type { AppData, Challenge, Company, EmployeeProfile, Person, WorkoutEntry } from "@/domain/types";

/** 1:20 am on 29 December in Brisbane, wellness day 28 December. */
export const NOW = "2026-12-28T15:20:00.000Z";
export const seed = loadSeed;

function must<Value>(value: Value | undefined, what: string): Value {
  if (value === undefined) throw new Error(`The sample data has no ${what}`);
  return value;
}
export const personIn = (data: AppData, id: string): Person =>
  must(
    data.people.find((person) => person.id === id),
    `person ${id}`,
  );
export const companyIn = (data: AppData, id: string): Company =>
  must(
    data.companies.find((company) => company.id === id),
    `company ${id}`,
  );
export const challengeIn = (data: AppData, id: string): Challenge =>
  must(
    data.challenges.find((challenge) => challenge.id === id),
    `challenge ${id}`,
  );
export const profileIn = (data: AppData, id: string): EmployeeProfile => must(data.profiles[id], `profile ${id}`);

export const workout = (change: Partial<WorkoutEntry> = {}): WorkoutEntry => ({
  id: "w",
  exerciseId: "squat",
  sets: 3,
  reps: 10,
  weightKg: 0,
  minutes: 0,
  distanceKm: 0,
  notes: "",
  loggedAt: NOW,
  wellnessDay: "2026-12-28",
  ...change,
});
export const withProfile = (data: AppData, id: string, change: Partial<EmployeeProfile>): AppData => ({
  ...data,
  profiles: { ...data.profiles, [id]: { ...profileIn(data, id), ...change } },
});
export const withPerson = (data: AppData, id: string, change: Partial<Person>): AppData => ({
  ...data,
  people: data.people.map((person) => (person.id === id ? { ...person, ...change } : person)),
});
export const withCompany = (data: AppData, id: string, change: Partial<Company>): AppData => ({
  ...data,
  companies: data.companies.map((company) => (company.id === id ? { ...company, ...change } : company)),
});
