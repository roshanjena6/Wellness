import { clearAttempts } from "../signInAttempts";
import { saveUiPreferences } from "../uiPreferences";
import { setChartData } from "./chartDataStore";
import { resetClock, startClockStore } from "./clockStore";
import { resetData, startDataStore } from "./dataStore";
import { changeSession, closeSession, startSessionStore, useSessionStore } from "./sessionStore";

/** Loads everything saved in this browser. Run it before the first render. Returns a function that stops it. */
export async function startStores(): Promise<() => void> {
  const stops = [await startDataStore(), startClockStore(), startSessionStore()];
  return () => {
    for (const stop of stops) stop();
  };
}

/** Reset demo. Ask first. The person stays signed in if their account is part of the sample data. */
export async function resetDemo(): Promise<void> {
  await resetData((data) => {
    resetClock();
    setChartData("ok");
    clearAttempts();
    saveUiPreferences({ programView: "list", historyPageSize: 10 });
    const person = data.people.find((item) => item.id === useSessionStore.getState().session?.personId);
    // The sample account may have an older session version than the one that was signed in.
    if (person?.status === "Active") changeSession({ sessionVersion: person.sessionVersion });
    else closeSession();
  });
}
