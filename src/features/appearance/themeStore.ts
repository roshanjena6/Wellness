import { animate, type AnimationPlaybackControls } from "motion/react";
import { flushSync } from "react-dom";
import { create } from "zustand";
import { durations, skyEase } from "@/components/motion/presets";
import { loadUiPreferences, onUiPreferencesChange, saveUiPreferences, type Theme } from "@/data/uiPreferences";

const useThemeStore = create<{ theme: Theme }>(() => ({ theme: "device" }));
export const useTheme = (): Theme => useThemeStore((state) => state.theme);

const deviceIsDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;
const isDark = (theme: Theme) => (theme === "device" ? deviceIsDark() : theme === "dark");

/** Puts the theme on the page. tokens.css follows the device unless `data-theme` says otherwise. */
function show(theme: Theme): void {
  const root = document.documentElement;
  if (theme === "device") delete root.dataset["theme"];
  else root.dataset["theme"] = theme;
  // The browser's own bar has one colour for each mode. A chosen theme keeps its colour on and the other off.
  for (const scheme of ["light", "dark"] as const)
    document
      .querySelector(`meta[name="theme-color"][data-scheme="${scheme}"]`)
      ?.setAttribute("media", theme === "device" ? `(prefers-color-scheme: ${scheme})` : theme === scheme ? "all" : "not all");
  useThemeStore.setState({ theme });
}

/** Run this before the first render, so the page never opens in the wrong colours. */
export function startTheme(): void {
  show(loadUiPreferences().theme);
  onUiPreferencesChange(() => {
    show(loadUiPreferences().theme);
  });
}

let reveal: AnimationPlaybackControls | null = null;

/** Saves the choice for this browser. The new colours spread out in a circle from the middle of `from`. */
export function changeTheme(theme: Theme, from: Element): void {
  const before = useThemeStore.getState().theme;
  if (theme === before) return;
  saveUiPreferences({ theme });
  const still =
    isDark(theme) === isDark(before) ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !("startViewTransition" in document);
  if (still) {
    show(theme);
    return;
  }

  const box = from.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const { style } = document.documentElement;
  reveal?.stop();
  style.setProperty("--reveal-x", `${x}px`);
  style.setProperty("--reveal-y", `${y}px`);
  style.setProperty("--reveal-radius", "0px");
  // The browser keeps a picture of the old page underneath while the circle grows. See base.css.
  const transition = document.startViewTransition(() => {
    flushSync(() => {
      show(theme);
    });
  });
  transition.ready.then(
    () => {
      reveal = animate(0, radius, {
        duration: durations.theme,
        ease: skyEase,
        onUpdate: (size) => {
          style.setProperty("--reveal-radius", `${size}px`);
        },
        onComplete: () => {
          transition.skipTransition();
        },
      });
    },
    () => undefined, // Another choice came first, or the page is hidden. The colours have still changed.
  );
}
