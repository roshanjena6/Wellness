import type { IconName } from "@/components/Icon";
import type { Role } from "@/domain/types";

export interface PageInfo {
  path: string;
  /** Menu name. */
  label: string;
  title: string;
  subtitle: string;
  icon: IconName;
  /** Not in the phone bar. Reached from Your account, More pages. */
  more?: boolean;
  /** The build phase that replaces the placeholder. */
  phase: number;
}
export interface TabInfo {
  path: string;
  label: string;
  subtitle: string;
}

const page = (
  path: string,
  label: string,
  icon: IconName,
  phase: number,
  subtitle: string,
  extra: { title?: string; more?: boolean } = {},
): PageInfo => ({ path, label, icon, phase, subtitle, title: extra.title ?? label, more: extra.more ?? false });
const more = { more: true };

export const roleNames: Record<Role, string> = {
  employee: "Employee",
  company: "Company admin",
  coach: "Coach",
  super: "Platform admin",
};

export const rolePages: Record<Role, readonly PageInfo[]> = {
  employee: [
    page("/today", "Today", "today", 6, ""),
    page("/train", "Train", "train", 4, "Do a session whenever it fits around your shift."),
    page("/eat", "Eat", "eat", 5, "Search, scan or add your own."),
    page(
      "/challenges",
      "Challenges",
      "challenges",
      6,
      "10 points for a day with a workout, 2 for a day with food logged. Extra entries on the same day don’t add points.",
    ),
    page("/community", "Community", "community", 7, "One shared space for shift workers from every company on WorkWell."),
    page("/documents", "Documents", "docs", 7, "Guides for everyone, plus resources from your company.", more),
    page("/you", "You", "you", 7, "Your shift details are private and optional. Your employer can’t see them.", more),
  ],
  company: [
    page("/company/people", "People", "people", 8, "You can’t see anyone’s food, workouts or shift details."),
    page(
      "/company/groups",
      "Groups",
      "groups",
      8,
      "Use these to organise people, target documents and group reports.",
      more,
    ),
    page(
      "/company/reports",
      "Reports",
      "reports",
      8,
      "Grouped results only. You can’t see anyone’s food, workouts or health details.",
    ),
    page("/company/challenges", "Challenges", "chal", 8, "These run for your company only."),
    page("/company/documents", "Documents", "cdocs", 8, "Documents you add here are visible only to your company."),
    page("/company/announcements", "Announcements", "ann", 8, "Goes to every employee at your company.", more),
    page("/company/branding", "Branding", "brand", 8, "Changes apply to your company only."),
    page("/company/activity", "Activity", "caudit", 8, "Admin actions at your company.", more),
  ],
  coach: [
    page("/coach/programs", "Programs", "cprog", 9, "Published programs appear for employees at every company."),
    page("/coach/exercises", "Exercises", "cex", 9, "Add movements to the shared library."),
    page("/coach/recipes", "Recipes", "crec", 9, "Nutrition values are for one serve and are labelled as estimates."),
    page("/coach/meal-plans", "Meal plans", "cplans", 9, "Recommended plans employees can copy and change."),
  ],
  super: [
    page("/platform/overview", "Overview", "xrep", 9, "Totals across every company. No individual records."),
    page("/platform/companies", "Companies", "comps", 9, "Each keeps its own people, documents, branding and reports."),
    page("/platform/people", "People", "speople", 9, "Switch company at the top."),
    page("/platform/challenges", "Challenges", "schal", 9, "These run across every company."),
    page("/platform/moderation", "Moderation", "mod", 7, "Moderators see display names, not employers."),
    page("/platform/documents", "Documents", "sdocs", 9, "Everyone on WorkWell can see these.", more),
    page("/platform/announcements", "Announcements", "ann", 9, "Goes to every employee on WorkWell.", more),
    page("/platform/audit", "Audit log", "audit", 9, "Admin actions across the platform.", more),
  ],
};

export const tabs: Readonly<Record<string, readonly TabInfo[]>> = {
  "/train": [
    { path: "/train/program", label: "My program", subtitle: "Do a session whenever it fits around your shift." },
    { path: "/train/programs", label: "Programs", subtitle: "Filter by what you have and how you feel." },
    { path: "/train/exercises", label: "Exercises", subtitle: "See how each movement works before you try it." },
    { path: "/train/history", label: "History", subtitle: "Everything you’ve logged." },
  ],
  "/eat": [
    { path: "/eat/log", label: "Food log", subtitle: "Search, scan or add your own." },
    { path: "/eat/plans", label: "Meal plans", subtitle: "Meals timed to your shift, not the clock." },
    { path: "/eat/recipes", label: "Recipes", subtitle: "Made to travel, reheat and eat at odd hours." },
    { path: "/eat/targets", label: "Targets", subtitle: "Estimates to guide you, not medical advice." },
  ],
};

export const signedOutPages: readonly PageInfo[] = [
  page("/login", "Sign in", "you", 3, "Wellness that fits around your shift.", { title: "WorkWell" }),
  page("/forgot-password", "Reset your password", "you", 3, "Enter your work email.", { title: "WorkWell" }),
  page("/set-password/:emailId", "Choose a password", "you", 3, "Choose a password.", { title: "WorkWell" }),
  page("/verify", "Enter your code", "you", 3, "Enter your code.", { title: "WorkWell" }),
];

export const everyonePages: readonly PageInfo[] = [
  page("/notifications", "Notifications", "bell", 3, "Reminders, replies and news."),
  page("/account", "Your account", "you", 3, "Password, sign-in security and your data."),
];

export const demoPages: readonly PageInfo[] = [
  page("/demo/whats-real", "What’s real in this prototype", "info", 3, "What works now, and what comes at launch."),
  page("/demo/inbox", "Demo inbox", "mail", 3, "Every email the app would have sent."),
];

export const firstPageOf = (role: Role): string => rolePages[role][0]?.path ?? "/account";

const isUnder = (pathname: string, path: string) => pathname === path || pathname.startsWith(`${path}/`);

/** The role whose menu holds this address, if any. */
export function roleOfPath(pathname: string): Role | null {
  const roles = Object.keys(rolePages) as Role[];
  return roles.find((role) => rolePages[role].some((item) => isUnder(pathname, item.path))) ?? null;
}

export const isSignedOutPath = (pathname: string): boolean =>
  signedOutPages.some((item) => isUnder(pathname, item.path.replace("/:emailId", "")));
