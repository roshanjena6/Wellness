import type { AppData, Company, EmployeeProfile, Id, Person } from "./types";

/** The profile this person uses in the Employee role, or null before their first time. */
export function profileIdFor(person: Person, company: Company | null): Id | null {
  return person.canUseAllCompanies ? (company?.sampleProfileId ?? null) : person.profileId;
}

export const emptyProfile = (id: Id, name: string, company: Pick<Company, "timeZone">): EmployeeProfile => ({
  id,
  name,
  alias: "",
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

/**
 * Clears logs, targets, plans, badges and joined challenges. Keeps the name, display name and everything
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
