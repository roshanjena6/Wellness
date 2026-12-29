import type { ComponentType } from "react";
import { Navigate, useLocation, type RouteObject } from "react-router";
import type { Role } from "@/domain/types";
import { NotFoundPage } from "@/features/placeholder/NotFoundPage";
import { PlaceholderPage } from "@/features/placeholder/PlaceholderPage";
import { SignInPage } from "@/features/auth/SignInPage";
import { showDemo } from "./config";
import { HomeRedirect, RoleGuard, SignedInOnly, SignedOutOnly } from "./guards";
import { rolePages, tabs, type PageInfo, type TabInfo } from "./navigation";
import { PageError } from "./PageError";
import { usePageHeader } from "./shell/pageHeader";
import { Shell } from "./shell/Shell";
import { useShell } from "./shell/useShell";
import { TabbedPages } from "./TabbedPages";

// An error on one page must not take the shell down. The key clears it when the address changes.
function PageErrorBoundary() {
  return <PageError key={useLocation().pathname} />;
}
const withBoundary = (route: RouteObject): RouteObject => ({ ...route, ErrorBoundary: PageErrorBoundary });
const placeholder = (page: PageInfo): RouteObject =>
  withBoundary({ path: page.path, element: <PlaceholderPage key={page.path} page={page} /> });

/** Sets the title, and starts afresh when the profile or company changes: no open rows, searches or page numbers carry over. */
function BuiltTab({ title, subtitle, Page }: { title: string; subtitle: string; Page: ComponentType }) {
  usePageHeader(title, subtitle);
  const { company, profile } = useShell();
  return <Page key={profile?.id ?? company.id} />;
}
/** Each page's code loads when it is first opened. */
type LoadPage = () => Promise<ComponentType>;
/**
 * Page files are small, so nothing shows while one loads. Every lazy route needs its own fallback:
 * without it, React Router drops the error when a page fails to load, and the page is blank.
 */
const lazyPage = (path: string, lazy: () => Promise<Pick<RouteObject, "Component" | "element">>): RouteObject =>
  withBoundary({ path, lazy, HydrateFallback: () => null });
const page = (path: string, load: LoadPage): RouteObject =>
  lazyPage(path, async () => ({ Component: await load() }));

/** Every tab in `navigation.ts` has its page here. */
const tabPages: Readonly<Record<string, LoadPage>> = {
  "/train/program": async () => (await import("@/features/train/MyProgramPage")).MyProgramPage,
  "/train/programs": async () => (await import("@/features/train/ProgramsPage")).ProgramsPage,
  "/train/exercises": async () => (await import("@/features/train/ExercisesPage")).ExercisesPage,
  "/train/history": async () => (await import("@/features/train/HistoryPage")).HistoryPage,
  "/eat/log": async () => (await import("@/features/eat/FoodLogPage")).FoodLogPage,
  "/eat/plans": async () => (await import("@/features/eat/MealPlansPage")).MealPlansPage,
  "/eat/recipes": async () => (await import("@/features/eat/RecipesPage")).RecipesPage,
  "/eat/targets": async () => (await import("@/features/eat/TargetsPage")).TargetsPage,
};
function tabRoute({ title }: PageInfo, tab: TabInfo): RouteObject {
  const load = tabPages[tab.path];
  if (!load) throw new Error(`No page for ${tab.path}`);
  return lazyPage(tab.path, async () => {
    const Page = await load();
    return { element: <BuiltTab key={tab.path} title={title} subtitle={tab.subtitle} Page={Page} /> };
  });
}

/** Pages without tabs. The others show a placeholder until their phase. */
const builtPages: Readonly<Record<string, LoadPage>> = {
  "/challenges": async () => (await import("@/features/challenges/ChallengesPage")).ChallengesPage,
  "/you": async () => (await import("@/features/you/YouPage")).YouPage,
  "/company/people": async () => (await import("@/features/people/PeoplePage")).PeoplePage,
  "/company/groups": async () => (await import("@/features/groups/GroupsPage")).GroupsPage,
  "/company/reports": async () => (await import("@/features/reports/ReportsPage")).ReportsPage,
  "/company/challenges": async () => (await import("@/features/challenges/ChallengeAdminPage")).ChallengeAdminPage,
  "/company/documents": async () => (await import("@/features/documents/DocumentAdminPage")).DocumentAdminPage,
  "/company/branding": async () => (await import("@/features/branding/BrandingPage")).BrandingPage,
  "/company/activity": async () => (await import("@/features/activity/ActivityPage")).ActivityPage,
  "/coach/programs": async () => (await import("@/features/coach/ProgramContentPage")).ProgramContentPage,
  "/coach/exercises": async () => (await import("@/features/coach/ExerciseContentPage")).ExerciseContentPage,
  "/coach/recipes": async () => (await import("@/features/coach/RecipeContentPage")).RecipeContentPage,
  "/coach/meal-plans": async () => (await import("@/features/coach/MealPlanContentPage")).MealPlanContentPage,
  "/platform/overview": async () => (await import("@/features/platform/OverviewPage")).OverviewPage,
  "/platform/companies": async () => (await import("@/features/platform/CompaniesPage")).CompaniesPage,
  "/platform/challenges": async () => (await import("@/features/challenges/ChallengeAdminPage")).ChallengeAdminPage,
  "/platform/documents": async () => (await import("@/features/documents/DocumentAdminPage")).DocumentAdminPage,
  "/platform/audit": async () => (await import("@/features/platform/AuditPage")).AuditPage,
  "/platform/moderation": async () => (await import("@/features/community/ModerationPage")).ModerationPage,
};
/** These write their own title or subtitle, from the person or company. */
const ownTitlePages: Readonly<Record<string, LoadPage>> = {
  "/today": async () => (await import("@/features/today/TodayPage")).TodayPage,
  "/community": async () => (await import("@/features/community/CommunityPage")).CommunityPage,
  "/documents": async () => (await import("@/features/documents/DocumentsPage")).DocumentsPage,
  "/company/announcements": async () =>
    (await import("@/features/announcements/AnnouncementsPage")).AnnouncementsPage,
  "/platform/announcements": async () =>
    (await import("@/features/announcements/AnnouncementsPage")).AnnouncementsPage,
  "/platform/people": async () => (await import("@/features/platform/PlatformPeoplePage")).PlatformPeoplePage,
};

function roleRoute(info: PageInfo): RouteObject[] {
  const pageTabs = tabs[info.path];
  const [firstTab] = pageTabs ?? [];
  if (pageTabs && firstTab)
    return [
      { path: info.path, element: <Navigate to={firstTab.path} replace /> },
      {
        element: <TabbedPages page={info} tabs={pageTabs} />,
        children: pageTabs.map((tab) => tabRoute(info, tab)),
      },
    ];
  const loadWithTitle = ownTitlePages[info.path];
  if (loadWithTitle) return [page(info.path, loadWithTitle)];
  const load = builtPages[info.path];
  if (!load) return [placeholder(info)];
  return [
    lazyPage(info.path, async () => {
      const Page = await load();
      return { element: <BuiltTab key={info.path} title={info.title} subtitle={info.subtitle} Page={Page} /> };
    }),
  ];
}

export const routes: RouteObject[] = [
  {
    element: <Shell />,
    children: [
      {
        element: <SignedInOnly />,
        children: [
          { index: true, element: <HomeRedirect /> },
          ...(Object.keys(rolePages) as Role[]).map((role) => ({
            element: <RoleGuard key={role} role={role} />,
            children: rolePages[role].flatMap(roleRoute),
          })),
          page("/notifications", async () => (await import("@/features/notifications/NotificationsPage")).NotificationsPage),
          page("/account", async () => (await import("@/features/account/AccountPage")).AccountPage),
        ],
      },
      {
        element: <SignedOutOnly />,
        children: [
          withBoundary({ path: "/login", element: <SignInPage /> }),
          page("/forgot-password", async () => (await import("@/features/auth/ForgotPasswordPage")).ForgotPasswordPage),
          page("/verify", async () => (await import("@/features/auth/VerifyPage")).VerifyPage),
        ],
      },
      // Opens for signed-in people too. Saving a password signs in the person the link is for.
      page("/set-password/:emailId", async () => (await import("@/features/auth/SetPasswordPage")).SetPasswordPage),
      ...(showDemo
        ? [
            page("/demo/whats-real", async () => (await import("@/features/demo/WhatsRealPage")).WhatsRealPage),
            page("/demo/inbox", async () => (await import("@/features/demo/DemoInbox")).DemoInboxPage),
          ]
        : []),
      ...(import.meta.env.DEV
        ? [
            page("/dev/components", async () => (await import("@/features/dev/ComponentsPage")).ComponentsPage),
          ]
        : []),
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];
