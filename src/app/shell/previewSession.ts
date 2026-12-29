/**
 * Stand-in for the session, clock and data stores, so the shell can be seen working.
 * Phases 2 and 3 replace it: only this file and useShell.ts know it exists.
 * It shows the Demo Reviewer, who has every role and company. Nothing here is saved.
 */
import { create } from "zustand";
import seedJson from "@/data/seed/seed-data.json";
import { addHours } from "@/domain/time";
import type { AppData, DemoClock, Id, Role } from "@/domain/types";
import { roleOfPath } from "../navigation";

export const previewData = seedJson as unknown as AppData;

interface PreviewSession {
  role: Role;
  companyId: Id;
  clock: DemoClock;
}

export const usePreviewSession = create<PreviewSession>(() => ({
  role: roleOfPath(window.location.pathname) ?? "employee",
  companyId: previewData.companies[0]?.id ?? "",
  clock: { useRealTime: false, now: "2026-12-28T15:20:00.000Z" },
}));

const setClock = (change: Partial<DemoClock>) => {
  usePreviewSession.setState(({ clock }) => ({ clock: { ...clock, ...change } }));
};

export const setRole = (role: Role): void => {
  usePreviewSession.setState({ role });
};
export const setCompany = (companyId: Id): void => {
  usePreviewSession.setState({ companyId });
};
export const moveClock = (hours: number): void => {
  setClock({ now: addHours(usePreviewSession.getState().clock.now, hours) });
};
export const setRealTime = (useRealTime: boolean): void => {
  setClock(useRealTime ? { useRealTime, now: new Date().toISOString() } : { useRealTime });
};

/** Follows the device clock, a minute at a time, while real time is on. */
export function startRealClock(): () => void {
  const timer = window.setInterval(() => {
    const { useRealTime, now } = usePreviewSession.getState().clock;
    const device = new Date().toISOString();
    if (useRealTime && device.slice(0, 16) !== now.slice(0, 16)) setClock({ now: device });
  }, 5000);
  return () => {
    window.clearInterval(timer);
  };
}
