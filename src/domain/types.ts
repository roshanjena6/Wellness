// WorkWell data model. Copy to src/domain/types.ts and use as the single source of truth.
// Times are ISO UTC strings. WellnessDay is "YYYY-MM-DD": the local date on which that wellness day STARTED.

export type Id = string;
export type IsoInstant = string;
export type WellnessDay = string;
export type ClockTime = string; // "HH:mm", 24-hour, local

export type Role = "employee" | "company" | "coach" | "super";
export type TimeZoneName = "Adelaide" | "Brisbane" | "Darwin" | "Hobart" | "Melbourne" | "Perth" | "Sydney";
export type EnergyUnit = "Cal" | "kJ";
export type MealTime = "When you wake" | "Before shift" | "Mid-shift" | "After shift" | "Evening" | "Snack";
export type Level = "Beginner" | "Intermediate" | "Advanced";
export type ShiftPreset = "Night" | "Morning" | "Afternoon";

export interface DepartmentSample {
  name: string; people: number; activated: number; active: number;
  inProgram: number; inChallenge: number; community: number; documents: number;
}
export interface CompanyLogo { dataUrl: string; aspectRatio: number }
export interface Company {
  id: Id; name: string; primaryColor: string; highlightColor: string; logo: CompanyLogo | null;
  joinedMonth: string; // "YYYY-MM"
  timeZone: TimeZoneName; status: "active" | "suspended"; minGroupSize: number;
  sampleDepartments: DepartmentSample[]; // sample analytics only
  extraDepartments: string[]; teams: string[];
  sampleProfileId: Id | null; // the profile the all-company reviewer uses in the Employee role
}

export interface Person {
  id: Id; companyId: Id | null; firstName: string; lastName: string; email: string;
  department: string; team: string; employeeId: string;
  status: "Invited" | "Active" | "Deactivated"; roles: Role[];
  passwordHash: string | null; mfaEnabled: boolean; sessionVersion: number;
  isDemo: boolean; canUseAllCompanies: boolean;
  addedInApp: boolean; // true for people added or imported here: they count live in reports
  profileId: Id | null; // created the first time they use the Employee role
}

export interface Nutrition { calories: number; protein: number; carbs: number; fat: number } // calories in Cal (kcal), rest in grams
export interface Food extends Nutrition { id: Id; name: string; serving: string; source: string; barcode: string | null }
export interface FoodEntry extends Nutrition {
  id: Id; name: string; serving: string; servings: number; meal: MealTime;
  loggedAt: IsoInstant; wellnessDay: WellnessDay; source: string;
}
export interface WorkoutEntry {
  id: Id; exerciseId: Id; sets: number; reps: number; weightKg: number; minutes: number; distanceKm: number;
  notes: string; loggedAt: IsoInstant; wellnessDay: WellnessDay;
}
export interface Exercise {
  id: Id; name: string; muscleGroup: string; equipment: string; level: Level;
  instructions: string; safety: string; videoUrl: string | null; builtIn: boolean;
}
export interface Program {
  id: Id; title: string; description: string; level: Level; weeks: number; sessionsPerWeek: number;
  equipment: string; exerciseIds: Id[]; published: boolean;
}
export interface Recipe extends Nutrition {
  id: Id; title: string; minutes: number; serves: number; dietaryLabel: string; ingredients: string[];
  method: string; source: string; published: boolean; photoFileId: Id | null;
}
export interface PlannedMeal { id: Id; when: MealTime; recipeId: Id; servings: number }
export interface MealPlan { id: Id; name: string; meals: PlannedMeal[]; published: boolean }

export interface CalculatorInput {
  age: number; heightCm: number; weightKg: number; formula: "midpoint" | "female" | "male";
  activity: 1.2 | 1.375 | 1.55 | 1.725; goal: 0.9 | 1 | 1.1;
}
export interface EnergyTarget { calories: number; proteinPct: number; fatPct: number } // carbs = the rest
export interface NotificationPreferences {
  workout: boolean; challenge: boolean; badge: boolean; community: boolean; news: boolean; email: boolean;
}
/** Empty until the person answers. */
export type Gender = "" | "woman" | "man" | "non-binary" | "another" | "not-said";
export interface EmployeeProfile {
  id: Id; name: string; alias: string; gender: Gender; energyUnit: EnergyUnit; timeZone: TimeZoneName;
  shift: { enabled: boolean; preset: ShiftPreset; start: ClockTime; end: ClockTime };
  sleep: { from: ClockTime; until: ClockTime }; dayStart: ClockTime;
  foodLog: FoodEntry[]; workoutLog: WorkoutEntry[]; customFoods: Food[];
  programId: Id | null; programPaused: boolean; mealPlans: MealPlan[]; favouritePlanIds: Id[];
  joinedChallengeIds: Id[]; badges: Record<Id, IsoInstant>;
  badgesInitialised: boolean; // false until the first check, which awards quietly
  inCommunity: boolean; showOnLeaderboards: boolean;
  calculator: CalculatorInput; target: EnergyTarget | null;
  preferences: NotificationPreferences; quietHours: { from: ClockTime; until: ClockTime };
  widgets: { challenge: boolean; badges: boolean; recommend: boolean };
  openedDocumentIds: Id[];
  remindersSent: { workoutDay: WellnessDay | null; challengeIds: Id[] };
}

export interface Challenge {
  id: Id; title: string; description: string; scope: "all" | Id; // "all" or a company id
  type: "points" | "team" | "company" | "goal"; counts: "both" | "workout" | "food";
  startDay: WellnessDay; endDay: WellnessDay; goalDays: number | null; published: boolean;
}
export interface Badge {
  id: Id; name: string; description: string; rule: "workout" | "streak" | "food" | "goal" | "post";
  threshold: number; icon: 0 | 1 | 2 | 3 | 4; visible: boolean;
}

export interface Comment { id: Id; profileId: Id | null; displayName: string; text: string; reportReason: string | null; removed: boolean }
export interface Post {
  id: Id; profileId: Id | null; displayName: string; text: string; createdAt: IsoInstant;
  supports: number; comments: Comment[]; reportReason: string | null; removed: boolean;
}
export interface LibraryDocument {
  id: Id; title: string; kind: string; scope: "all" | Id; audience: string; // department or team name, "" for everyone
  role: "" | "company"; body: string; link: string;
  file: { fileId: Id; name: string; mimeType: string } | null; allowDownload: boolean; opens: number;
}
export type NotificationCategory = "workout" | "challenge" | "badge" | "community" | "news" | "security";
export interface AppNotification {
  id: Id; category: NotificationCategory; title: string; body: string; linkTo: string | null;
  createdAt: IsoInstant; deliverAt: IsoInstant | null; read: boolean;
}
export interface DemoEmail {
  id: Id; to: string; subject: string; body: string; sentAt: IsoInstant;
  action: { kind: "set-password"; personId: Id; label: string; used: boolean } | null;
}
export interface Announcement { id: Id; title: string; body: string; sentAt: IsoInstant; scope: "all" | Id; recipients: number }
export interface AuditEntry { id: Id; at: IsoInstant; companyId: Id | null; actor: string; action: string }

export interface AppData {
  schemaVersion: 3;
  companies: Company[]; people: Person[]; profiles: Record<Id, EmployeeProfile>;
  exercises: Exercise[]; programs: Program[]; recipes: Recipe[]; mealPlans: MealPlan[];
  challenges: Challenge[]; badges: Badge[]; posts: Post[]; supportedPostIds: Record<Id, Id[]>;
  communitySuspensions: Record<string, string>; // suspensionKey() in community.ts to display name
  documents: LibraryDocument[];
  notifications: Record<Id, AppNotification[]>; // key: profile id for employees, person id for admins
  demoInbox: DemoEmail[]; announcements: Announcement[]; audit: AuditEntry[];
}
export interface SessionState {
  personId: Id | null; sessionVersion: number; lastActiveAt: IsoInstant | null; role: Role; companyId: Id;
}
export interface DemoClock { useRealTime: boolean; now: IsoInstant }
