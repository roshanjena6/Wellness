import { create } from "zustand";
import {
  countVisit,
  loadInstallChoices,
  saveInstallClosed,
  saveInstalled,
  wasInstalled,
  type InstallChoices,
} from "@/data/installChoices";
import { isAndroid, isAppleMobile, showsInstallCard } from "@/domain/install";

/** Chrome and Edge send this when WorkWell can be installed. TypeScript doesn't know it yet. */
interface InstallOffer extends Event {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
const isOffer = (event: Event): event is InstallOffer => "prompt" in event && "userChoice" in event;

const useInstallStore = create<InstallChoices & { offer: InstallOffer | null; installed: boolean; openedAt: number; popup: boolean }>(() => ({
  visits: 0,
  closedAt: null,
  offer: null,
  installed: false,
  openedAt: 0,
  popup: false,
}));

const phoneKind = (): "apple" | "android" | null =>
  isAppleMobile(navigator.userAgent, navigator.maxTouchPoints)
    ? "apple"
    : isAndroid(navigator.userAgent)
      ? "android"
      : null;

/** Run this before anything that waits, because the browser makes its offer only once. */
export function startInstall(): void {
  const isNewVisit = countVisit();
  const opened = window.matchMedia("(display-mode: standalone)");
  const isOpenedAsApp = () => opened.matches || ("standalone" in navigator && navigator.standalone === true);
  const installed = isOpenedAsApp();
  useInstallStore.setState({
    ...loadInstallChoices(),
    installed,
    openedAt: Date.now(),
    popup: isNewVisit && !installed && !wasInstalled() && phoneKind() !== null,
  });
  opened.addEventListener("change", () => {
    useInstallStore.setState({ installed: isOpenedAsApp() });
  });
  window.addEventListener("beforeinstallprompt", (event) => {
    if (!isOffer(event)) return;
    event.preventDefault(); // The card asks instead of the browser's own banner.
    saveInstalled(false); // The browser only offers what isn't installed, so it may have been removed.
    useInstallStore.setState({ offer: event, installed: false });
  });
  window.addEventListener("appinstalled", () => {
    saveInstalled(true);
    useInstallStore.setState({ offer: null, installed: true, popup: false });
  });
}

/** Which card to show here, if any. */
export function useInstallCard(place: "today" | "account"): "offer" | "apple" | null {
  const { offer, installed, visits, closedAt, openedAt } = useInstallStore();
  if (installed || !showsInstallCard({ visits, closedAt }, place, openedAt)) return null;
  if (offer) return "offer";
  return phoneKind() === "apple" ? "apple" : null;
}

/** What the pop-up on phones shows, once each visit. It has steps until the browser offers to install. */
export function useInstallPopup(): "offer" | "apple" | "android" | null {
  const { offer, installed, popup } = useInstallStore();
  if (!popup || installed) return null;
  return offer ? "offer" : phoneKind();
}
export const closeInstallPopup = (): void => {
  useInstallStore.setState({ popup: false });
};

export async function install(): Promise<void> {
  const { offer } = useInstallStore.getState();
  if (!offer) return;
  // Each offer works once. The browser makes a new one if the person says no.
  useInstallStore.setState({ offer: null });
  await offer.prompt();
  if ((await offer.userChoice).outcome === "accepted") useInstallStore.setState({ installed: true });
}

export function closeInstallCard(): void {
  const closedAt = new Date().toISOString();
  saveInstallClosed(closedAt);
  useInstallStore.setState({ closedAt });
}
