import { create } from "zustand";
import { addHours } from "@/domain/time";
import type { DemoClock, IsoInstant } from "@/domain/types";
import { onOtherTab, readSaved, writeSaved } from "../browserStorage";
import { flag, instant, shape } from "../checks";

const KEY = "workwell:clock";
/** 1:20 am on 29 December in Brisbane, so the sample data lines up. */
export const startClock: DemoClock = { useRealTime: false, now: "2026-12-28T15:20:00.000Z" };
const check = shape<DemoClock>({ useRealTime: flag, now: instant });
const deviceNow = (): IsoInstant => new Date().toISOString();

export const useClockStore = create<DemoClock>(() => startClock);
export const getNow = (): IsoInstant => {
  const { useRealTime, now } = useClockStore.getState();
  return useRealTime ? deviceNow() : now;
};

function setClock(clock: DemoClock): void {
  useClockStore.setState(clock);
  writeSaved(KEY, clock);
}
export const moveClock = (hours: number): void => {
  const { useRealTime, now } = useClockStore.getState();
  if (!useRealTime) setClock({ useRealTime, now: addHours(now, hours) });
};
/** Turning real time off leaves the clock where it is. */
export const setRealTime = (useRealTime: boolean): void => {
  setClock({ useRealTime, now: useRealTime ? deviceNow() : getNow() });
};
export const resetClock = (): void => {
  setClock(startClock);
};

function load(): void {
  const saved = readSaved(KEY, check) ?? startClock;
  useClockStore.setState(saved.useRealTime ? { useRealTime: true, now: deviceNow() } : saved);
}

/** Loads the clock, follows other tabs, and ticks once a minute while real time is on. */
export function startClockStore(): () => void {
  load();
  const stopListening = onOtherTab(KEY, load);
  const timer = setInterval(() => {
    const { useRealTime, now } = useClockStore.getState();
    const device = deviceNow();
    if (useRealTime && device.slice(0, 16) !== now.slice(0, 16)) useClockStore.setState({ now: device });
  }, 5000);
  return () => {
    stopListening();
    clearInterval(timer);
  };
}
