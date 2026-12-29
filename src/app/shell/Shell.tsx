import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router";
import { clearErrors, showSuccess } from "@/components/messages/store";
import { Sky } from "@/components/sky/Sky";
import { isSignedOutPath, roleOfPath } from "../navigation";
import { HeaderControls } from "./HeaderControls";
import { PageTitle } from "./PageTitle";
import { startRealClock } from "./previewSession";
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
  const signedOut = isSignedOutPath(pathname);
  const full = pathname === "/today";
  // Coach and platform pages belong to no company, except the platform's People page.
  const showsCompany = shell.role === "employee" || shell.role === "company" || pathname === "/platform/people";

  useBranding(showsCompany && !signedOut ? shell.company : null);
  useEffect(startRealClock, []);
  usePageChange(pathname);
  useNewDayMessage(shell.wellnessDay);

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
        <Sky {...skyFor(shell)} full={full}>
          <HeaderControls shell={shell} signedOut={signedOut} showsCompany={showsCompany} />
          <PageTitle full={full} />
        </Sky>
        <main className={styles.main}>
          <Outlet />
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
    clearErrors();
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  }, [pathname]);
}

function useNewDayMessage(wellnessDay: string | null) {
  const role = roleOfPath(useLocation().pathname);
  const company = useShell().company.id;
  const previous = useRef({ wellnessDay, company, role });
  useEffect(() => {
    const before = previous.current;
    previous.current = { wellnessDay, company, role };
    const samePerson = before.company === company && before.role === role;
    if (samePerson && wellnessDay && before.wellnessDay && before.wellnessDay !== wellnessDay)
      showSuccess("A new wellness day has started");
  }, [wellnessDay, company, role]);
}
