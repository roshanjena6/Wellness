import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router";
import { clearErrorsOnPageChange, showSuccess } from "@/components/messages/store";
import { Sky } from "@/components/sky/Sky";
import { useDataStore } from "@/data/stores/dataStore";
import type { EmployeeProfile, WellnessDay } from "@/domain/types";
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
  useAppBadge(signedOut ? 0 : shell.unread);
  usePageChange(pathname);
  useNewDayMessage(shell.profile, shell.wellnessDay);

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

/**
 * Scrolls up, clears errors and moves focus to the title, except on the first page.
 * The address changes a moment before the page does. Someone who has already moved on by then keeps their place.
 */
function usePageChange(pathname: string) {
  const previous = useRef(pathname);
  const lastUsed = useRef<string>(undefined);
  useEffect(() => {
    const remember = () => {
      lastUsed.current = window.location.pathname;
    };
    // Focus may already be in the right place, so a key press counts too.
    document.addEventListener("focusin", remember);
    document.addEventListener("keydown", remember, true);
    return () => {
      document.removeEventListener("focusin", remember);
      document.removeEventListener("keydown", remember, true);
    };
  }, []);
  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    clearErrorsOnPageChange();
    window.scrollTo(0, 0);
    const movedOn = lastUsed.current === window.location.pathname && document.activeElement !== document.body;
    if (!movedOn) document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  }, [pathname]);
}

/** The unread count on the installed app's icon, where the device supports it. */
function useAppBadge(unread: number) {
  useEffect(() => {
    if (!("setAppBadge" in navigator)) return;
    (unread ? navigator.setAppBadge(unread) : navigator.clearAppBadge()).catch(() => undefined);
  }, [unread]);
}

function useNewDayMessage(profile: EmployeeProfile | null, wellnessDay: WellnessDay | null) {
  // Another person's day, or choosing a new start time or time zone, isn't a new day.
  const clock = profile && `${profile.id} ${profile.dayStart} ${profile.timeZone}`;
  const previous = useRef({ clock, wellnessDay });
  useEffect(() => {
    const before = previous.current;
    previous.current = { clock, wellnessDay };
    // Going back, on Reset demo, isn't a new day either.
    if (wellnessDay && before.wellnessDay && before.clock === clock && wellnessDay > before.wellnessDay)
      showSuccess("A new wellness day has started");
  }, [clock, wellnessDay]);
}
