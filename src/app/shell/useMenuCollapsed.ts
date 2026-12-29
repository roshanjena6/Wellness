import { useState, useSyncExternalStore } from "react";
import { loadUiPreferences, saveUiPreferences } from "@/data/uiPreferences";

const query = "(min-width: 761px) and (max-width: 1079px)";
function subscribe(onChange: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", onChange);
  return () => {
    media.removeEventListener("change", onChange);
  };
}

/** Starts collapsed on medium screens. Once the person chooses, their choice is remembered. */
export function useMenuCollapsed(): [collapsed: boolean, toggle: () => void] {
  const medium = useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
  const [choice, setChoice] = useState(() => loadUiPreferences().menuCollapsed);
  const collapsed = choice ?? medium;
  return [
    collapsed,
    () => {
      setChoice(!collapsed);
      saveUiPreferences({ menuCollapsed: !collapsed });
    },
  ];
}
