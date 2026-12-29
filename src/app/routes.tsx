import { Navigate, Outlet, useLocation, type RouteObject } from "react-router";
import type { Role } from "@/domain/types";
import { NotFoundPage } from "@/features/placeholder/NotFoundPage";
import { PlaceholderPage } from "@/features/placeholder/PlaceholderPage";
import { TabbedPlaceholder } from "@/features/placeholder/TabbedPlaceholder";
import { TodayPlaceholder } from "@/features/placeholder/TodayPlaceholder";
import { showDemo } from "./config";
import { demoPages, everyonePages, firstPageOf, rolePages, signedOutPages, tabs, type PageInfo } from "./navigation";
import { PageError } from "./PageError";
import { Shell } from "./shell/Shell";
import { useShell } from "./shell/useShell";

function HomeRedirect() {
  return <Navigate to={firstPageOf(useShell().role)} replace />;
}

/** Sends people away from pages their current role can't use. Phase 3 adds sign-in and suspended companies. */
function RoleGuard({ role }: { role: Role }) {
  const current = useShell().role;
  return current === role ? <Outlet /> : <Navigate to={firstPageOf(current)} replace />;
}

// An error on one page must not take the shell down. The key clears it when the address changes.
function PageErrorBoundary() {
  return <PageError key={useLocation().pathname} />;
}
const withBoundary = (route: RouteObject): RouteObject => ({ ...route, ErrorBoundary: PageErrorBoundary });
const placeholder = (page: PageInfo): RouteObject =>
  withBoundary({ path: page.path, element: <PlaceholderPage key={page.path} page={page} /> });

function roleRoute(page: PageInfo): RouteObject[] {
  const pageTabs = tabs[page.path];
  const [firstTab] = pageTabs ?? [];
  if (pageTabs && firstTab)
    return [
      { path: page.path, element: <Navigate to={firstTab.path} replace /> },
      {
        element: <TabbedPlaceholder page={page} tabs={pageTabs} />,
        children: pageTabs.map((tab) =>
          withBoundary({ path: tab.path, element: <PlaceholderPage key={tab.path} page={{ ...page, ...tab }} /> }),
        ),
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
      { index: true, element: <HomeRedirect /> },
      ...(Object.keys(rolePages) as Role[]).map((role) => ({
        element: <RoleGuard role={role} />,
        children: rolePages[role].flatMap(roleRoute),
      })),
      ...signedOutPages.map(placeholder),
      ...everyonePages.map(placeholder),
      ...(showDemo ? demoPages.map(placeholder) : []),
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
