import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router";
import { clearErrorsOnPageChange, showSuccess } from "@/components/messages/store";
import { Sky } from "@/components/sky/Sky";
import { useDataStore } from "@/data/stores/dataStore";
import type { Id, WellnessDay } from "@/domain/types";
import { isSignedOutPath } from "../navigation";
import { HeaderControls } from "./HeaderControls";
import { PageTitle } from "./PageTitle";
import { SideMenu } from "./SideMenu";
import { useBranding } from "./useBranding";
import { useMenuCollapsed } from "./useMenuCollapsed";
import { skyFor, useShell } from "./useShell";
import styles from "./Shell.module.css";

/** The frame around every page. It stays mounted, so the sky can glide from page to page. */
export function Shell() {
  const shell = useShell();
  const { pathname } = useLocation();
  const [collapsed, toggleMenu] = useMenuCollapsed();
  const resets = useDataStore((state) => state.resets);
  const signedOut = isSignedOutPath(pathname) || !shell.person;
  const full = pathname === "/today";
  // Coach and platform pages belong to no company, except the platform's People page.
  const showsCompany = shell.role === "employee" || shell.role === "company" || pathname === "/platform/people";

  useBranding(showsCompany && !signedOut ? shell.company : null);
  usePageChange(pathname);
  useNewDayMessage(shell.profile?.id ?? null, shell.wellnessDay);

  return (
    <div className={[styles.app, signedOut ? styles.signedOut : "", collapsed ? styles.collapsed : ""].join(" ")}>
      {!signedOut && (
        <SideMenu
          role={shell.role}
          company={showsCompany ? shell.company : null}
          collapsed={collapsed}
          onToggle={toggleMenu}
        />
      )}
      <div className={styles.column}>
        <Sky {...skyFor(shell, signedOut)} full={full}>
          <HeaderControls shell={shell} signedOut={signedOut} showsCompany={showsCompany} />
          <PageTitle full={full} />
        </Sky>
        <main className={styles.main}>
          {/* Reset demo also drops page numbers, filters and open rows. */}
          <Outlet key={resets} />
        </main>
      </div>
    </div>
  );
}

/** Scrolls up, clears errors and moves focus to the title, except on the first page. */
function usePageChange(pathname: string) {
  const previous = useRef(pathname);
  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    clearErrorsOnPageChange();
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  }, [pathname]);
}

function useNewDayMessage(profileId: Id | null, wellnessDay: WellnessDay | null) {
  const previous = useRef({ profileId, wellnessDay });
  useEffect(() => {
    const before = previous.current;
    previous.current = { profileId, wellnessDay };
    // Another person's day, or going back on Reset demo, isn't a new day.
    if (wellnessDay && before.wellnessDay && before.profileId === profileId && wellnessDay > before.wellnessDay)
      showSuccess("A new wellness day has started");
  }, [profileId, wellnessDay]);
}
