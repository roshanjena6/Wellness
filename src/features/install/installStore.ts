import { create } from "zustand";
import { countVisit, loadInstallChoices, saveInstallClosed, type InstallChoices } from "@/data/installChoices";
import { isAppleMobile, showsInstallCard } from "@/domain/install";

/** Chrome and Edge send this when WorkWell can be installed. TypeScript doesn't know it yet. */
interface InstallOffer extends Event {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
const isOffer = (event: Event): event is InstallOffer => "prompt" in event && "userChoice" in event;

const useInstallStore = create<InstallChoices & { offer: InstallOffer | null; installed: boolean; openedAt: number }>(() => ({
  visits: 0,
  closedAt: null,
  offer: null,
  installed: false,
  openedAt: 0,
}));

/** Run this before anything that waits, because the browser makes its offer only once. */
export function startInstall(): void {
  countVisit();
  const opened = window.matchMedia("(display-mode: standalone)");
  const isOpenedAsApp = () => opened.matches || ("standalone" in navigator && navigator.standalone === true);
  useInstallStore.setState({ ...loadInstallChoices(), installed: isOpenedAsApp(), openedAt: Date.now() });
  opened.addEventListener("change", () => {
    useInstallStore.setState({ installed: isOpenedAsApp() });
  });
  window.addEventListener("beforeinstallprompt", (event) => {
    if (!isOffer(event)) return;
    event.preventDefault(); // The card asks instead of the browser's own banner.
    useInstallStore.setState({ offer: event, installed: false });
  });
  window.addEventListener("appinstalled", () => {
    useInstallStore.setState({ offer: null, installed: true });
  });
}

/** Which card to show here, if any. */
export function useInstallCard(place: "today" | "account"): "offer" | "apple" | null {
  const { offer, installed, visits, closedAt, openedAt } = useInstallStore();
  if (installed || !showsInstallCard({ visits, closedAt }, place, openedAt)) return null;
  if (offer) return "offer";
  return isAppleMobile(navigator.userAgent, navigator.maxTouchPoints) ? "apple" : null;
}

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
