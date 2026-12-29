import { bodyLimits } from "./nutrition";
import { refuse, type Result } from "./result";
import type { AppData, CalculatorInput, Company, EmployeeProfile, Id, Person } from "./types";

/** The profile this person uses in the Employee role, or null before their first time. */
export function profileIdFor(person: Person, company: Company | null): Id | null {
  return person.canUseAllCompanies ? (company?.sampleProfileId ?? null) : person.profileId;
}

export const emptyProfile = (id: Id, name: string, company: Pick<Company, "timeZone">): EmployeeProfile => ({
  id,
  name,
  alias: "",
  gender: "",
  energyUnit: "Cal",
  timeZone: company.timeZone,
  shift: { enabled: false, preset: "Night", start: "19:00", end: "07:00" },
  sleep: { from: "08:30", until: "15:00" },
  dayStart: "15:00",
  foodLog: [],
  workoutLog: [],
  customFoods: [],
  programId: null,
  programPaused: false,
  mealPlans: [],
  favouritePlanIds: [],
  joinedChallengeIds: [],
  badges: {},
  badgesInitialised: false,
  inCommunity: false,
  showOnLeaderboards: true,
  calculator: { age: 38, heightCm: 172, weightKg: 78, formula: "midpoint", activity: 1.375, goal: 1 },
  target: null,
  preferences: { workout: true, challenge: true, badge: true, community: true, news: true, email: false },
  quietHours: { from: "08:00", until: "15:30" },
  widgets: { challenge: true, badges: true, recommend: true },
  openedDocumentIds: [],
  remindersSent: { workoutDay: null, challengeIds: [] },
});

/** Creates the profile the first time someone uses the Employee role. The all-company reviewer becomes Alex. */
export function ensureProfile(data: AppData, person: Person, company: Company, id: Id): { data: AppData; profileId: Id } {
  const existing = profileIdFor(person, company);
  if (existing && data.profiles[existing]) return { data, profileId: existing };
  const profileId = existing ?? id;
  const profile = emptyProfile(profileId, person.canUseAllCompanies ? "Alex" : person.firstName, company);
  const next = { ...data, profiles: { ...data.profiles, [profileId]: profile } };
  return {
    profileId,
    data: person.canUseAllCompanies
      ? {
          ...next,
          companies: data.companies.map((item) =>
            item.id === company.id ? { ...item, sampleProfileId: profileId } : item,
          ),
        }
      : { ...next, people: data.people.map((item) => (item.id === person.id ? { ...item, profileId } : item)) },
  };
}

export const changeProfile = (data: AppData, id: Id, change: (profile: EmployeeProfile) => EmployeeProfile): AppData => {
  const profile = data.profiles[id];
  return profile ? { ...data, profiles: { ...data.profiles, [id]: change(profile) } } : data;
};

/** What a person can change about themselves. The name is what the app calls them. */
export type OwnDetails = Pick<Person, "firstName" | "lastName"> &
  Pick<EmployeeProfile, "name" | "gender"> &
  Pick<CalculatorInput, "age" | "heightCm" | "weightKg">;

export function checkOwnDetails(details: OwnDetails): Result {
  if (!details.firstName) return refuse("Enter your first name", undefined, "firstName");
  if (!details.lastName) return refuse("Enter your last name", undefined, "lastName");
  if (!details.name) return refuse("Enter the name you’d like us to use", undefined, "name");
  const body = [
    ["age", "Enter an age from 18 to 90"],
    ["heightCm", "Enter a height from 130 to 220 cm"],
    ["weightKg", "Enter a weight from 35 to 250 kg"],
  ] as const;
  for (const [field, message] of body) {
    const [least, most] = bodyLimits[field];
    if (!(details[field] >= least && details[field] <= most)) return refuse(message, undefined, field);
  }
  return { ok: true };
}

/** The calculator on Targets uses the same age, height and weight. A saved target stays as it is. */
export function changeOwnDetails(data: AppData, personId: Id, profileId: Id, details: OwnDetails): AppData {
  const { firstName, lastName, name, gender, age, heightCm, weightKg } = details;
  const people = data.people.map((person) => (person.id === personId ? { ...person, firstName, lastName } : person));
  return changeProfile({ ...data, people }, profileId, (profile) => ({
    ...profile,
    name,
    gender,
    calculator: { ...profile.calculator, age, heightCm, weightKg },
  }));
}

/**
 * Clears logs, targets, body details, plans, badges and joined challenges. Keeps the name, display name and everything
 * on Shift and preferences.
 */
export const clearedProfile = (profile: EmployeeProfile): EmployeeProfile => ({
  ...emptyProfile(profile.id, profile.name, profile),
  alias: profile.alias,
  inCommunity: profile.inCommunity,
  showOnLeaderboards: profile.showOnLeaderboards,
  energyUnit: profile.energyUnit,
  shift: profile.shift,
  sleep: profile.sleep,
  dayStart: profile.dayStart,
  preferences: profile.preferences,
  quietHours: profile.quietHours,
  widgets: profile.widgets,
  badgesInitialised: true,
});

/** Whose profile it is. A company's sample profile may belong to nobody in the directory. */
export function ownerOf(
  data: Pick<AppData, "people" | "companies">,
  profileId: Id,
): { companyId: Id; person: Person | null } | null {
  const person = data.people.find((item) => item.profileId === profileId) ?? null;
  const companyId = person?.companyId ?? data.companies.find((item) => item.sampleProfileId === profileId)?.id;
  return companyId ? { companyId, person } : null;
}

/** Active people in the Employee role, for announcements and new challenges. "all" means every company. */
export const activeEmployees = (data: Pick<AppData, "people">, scope: Id | "all"): Person[] =>
  data.people.filter(
    (person) =>
      person.companyId !== null &&
      (scope === "all" || person.companyId === scope) &&
      person.status === "Active" &&
      person.roles.includes("employee"),
  );
