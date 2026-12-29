import type { ComponentType } from "react";
import { Navigate, useLocation, type RouteObject } from "react-router";
import type { Role } from "@/domain/types";
import { NotFoundPage } from "@/features/placeholder/NotFoundPage";
import { PlaceholderPage } from "@/features/placeholder/PlaceholderPage";
import { TodayPlaceholder } from "@/features/placeholder/TodayPlaceholder";
import { AccountPage } from "@/features/account/AccountPage";
import { ForgotPasswordPage } from "@/features/auth/ForgotPasswordPage";
import { SetPasswordPage } from "@/features/auth/SetPasswordPage";
import { SignInPage } from "@/features/auth/SignInPage";
import { VerifyPage } from "@/features/auth/VerifyPage";
import { DemoInboxPage } from "@/features/demo/DemoInbox";
import { WhatsRealPage } from "@/features/demo/WhatsRealPage";
import { NotificationsPage } from "@/features/notifications/NotificationsPage";
import { ExercisesPage } from "@/features/train/ExercisesPage";
import { HistoryPage } from "@/features/train/HistoryPage";
import { MyProgramPage } from "@/features/train/MyProgramPage";
import { ProgramsPage } from "@/features/train/ProgramsPage";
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

/** Sets the title, and starts afresh when the profile changes: no open rows, searches or page numbers carry over. */
function BuiltTab({ title, subtitle, Page }: { title: string; subtitle: string; Page: ComponentType }) {
  usePageHeader(title, subtitle);
  return <Page key={useShell().profile?.id} />;
}
/** Tabs that are built. The others show a placeholder. */
const builtTabs: Readonly<Record<string, ComponentType>> = {
  "/train/program": MyProgramPage,
  "/train/programs": ProgramsPage,
  "/train/exercises": ExercisesPage,
  "/train/history": HistoryPage,
};
function tabRoute(page: PageInfo, tab: TabInfo): RouteObject {
  const Page = builtTabs[tab.path];
  const element = Page ? (
    <BuiltTab key={tab.path} title={page.title} subtitle={tab.subtitle} Page={Page} />
  ) : (
    <PlaceholderPage key={tab.path} page={{ ...page, ...tab }} />
  );
  return withBoundary({ path: tab.path, element });
}

function roleRoute(page: PageInfo): RouteObject[] {
  const pageTabs = tabs[page.path];
  const [firstTab] = pageTabs ?? [];
  if (pageTabs && firstTab)
    return [
      { path: page.path, element: <Navigate to={firstTab.path} replace /> },
      {
        element: <TabbedPages page={page} tabs={pageTabs} />,
        children: pageTabs.map((tab) => tabRoute(page, tab)),
      },
    ];
  if (page.path === "/today") return [withBoundary({ path: page.path, element: <TodayPlaceholder page={page} /> })];
  return [placeholder(page)];
}

export const routes: RouteObject[] = [
  {
    element: <Shell />,
    // Only the development page loads late, so there is nothing to show while the first page loads.
    HydrateFallback: () => null,
    children: [
      {
        element: <SignedInOnly />,
        children: [
          { index: true, element: <HomeRedirect /> },
          ...(Object.keys(rolePages) as Role[]).map((role) => ({
            element: <RoleGuard key={role} role={role} />,
            children: rolePages[role].flatMap(roleRoute),
          })),
          withBoundary({ path: "/notifications", element: <NotificationsPage /> }),
          withBoundary({ path: "/account", element: <AccountPage /> }),
        ],
      },
      {
        element: <SignedOutOnly />,
        children: [
          withBoundary({ path: "/login", element: <SignInPage /> }),
          withBoundary({ path: "/forgot-password", element: <ForgotPasswordPage /> }),
          withBoundary({ path: "/verify", element: <VerifyPage /> }),
        ],
      },
      // Opens for signed-in people too. Saving a password signs in the person the link is for.
      withBoundary({ path: "/set-password/:emailId", element: <SetPasswordPage /> }),
      ...(showDemo
        ? [
            withBoundary({ path: "/demo/whats-real", element: <WhatsRealPage /> }),
            withBoundary({ path: "/demo/inbox", element: <DemoInboxPage /> }),
          ]
        : []),
      ...(import.meta.env.DEV
        ? [
            withBoundary({
              path: "/dev/components",
              lazy: async () => ({ Component: (await import("@/features/dev/ComponentsPage")).ComponentsPage }),
            }),
          ]
        : []),
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];
