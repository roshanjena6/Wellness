import { create } from "zustand";
import { saveNow } from "@/data/stores/dataStore";

const CHECK_EVERY = 60 * 60_000;

/** A new version is downloaded and waiting for the person to say yes. */
export const useUpdateStore = create<{ ready: boolean }>(() => ({ ready: false }));
const setReady = (ready: boolean) => {
  useUpdateStore.setState({ ready });
};

let registration: ServiceWorkerRegistration | null = null;
let accepted = false;

/** Saves the app for offline use, and watches for new versions. Only the built app has a service worker. */
export async function startUpdates(): Promise<void> {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const worker = navigator.serviceWorker;
  let controlled = worker.controller !== null;
  worker.addEventListener("controllerchange", () => {
    if (accepted) window.location.reload();
    // Another tab took the update. Someone may be typing in this one, so it asks too.
    else if (controlled) setReady(true);
    controlled = true;
  });
  try {
    registration = await worker.register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: "none" });
  } catch {
    return; // Private windows can refuse. The app still works online.
  }
  const current = registration;
  // The first version passes through "waiting" too, but it has nothing to replace.
  const look = () => {
    if (current.waiting && current.active) setReady(true);
  };
  look();
  current.addEventListener("updatefound", () => {
    current.installing?.addEventListener("statechange", look);
  });
  const check = () => {
    if (navigator.onLine && document.visibilityState === "visible") current.update().catch(() => undefined);
  };
  // An installed app can stay open for days.
  document.addEventListener("visibilitychange", check);
  setInterval(check, CHECK_EVERY);
}

/** Saves first, then reloads into the new version, which brings the saved data up to date as it starts. */
export async function openNewVersion(): Promise<void> {
  await saveNow();
  accepted = true;
  if (registration?.waiting) registration.waiting.postMessage({ type: "SKIP_WAITING" });
  else window.location.reload();
}

/** The message comes back the next time the app opens. */
export const updateLater = (): void => {
  setReady(false);
};
