import { useLayoutEffect, type RefObject } from "react";
import { needsEdge, textColourOn } from "@/domain/branding";
import type { Company } from "@/domain/types";
import { useTheme } from "@/features/appearance/themeStore";

const VARIABLES = ["--brand", "--on-brand", "--brand-edge", "--brand-2"] as const;

/**
 * Applies a company's two colours to the whole page, or to one element for a preview.
 * With no company, the WorkWell colours in tokens.css apply.
 */
export function useBranding(
  company: Pick<Company, "primaryColor" | "highlightColor"> | null,
  element?: RefObject<HTMLElement | null>,
): void {
  const primary = company?.primaryColor;
  const highlight = company?.highlightColor;
  const theme = useTheme();
  useLayoutEffect(() => {
    const root = element?.current ?? document.documentElement;
    const dark = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      for (const name of VARIABLES) root.style.removeProperty(name);
      const computed = getComputedStyle(root);
      const brand = primary ?? computed.getPropertyValue("--color-primary").trim();
      const surface = computed.getPropertyValue("--color-surface").trim();
      if (primary && highlight) {
        root.style.setProperty("--brand", primary);
        root.style.setProperty("--on-brand", textColourOn(primary));
        root.style.setProperty("--brand-2", highlight);
      }
      if (/^#[\da-f]{6}$/i.test(brand) && needsEdge(brand, surface))
        root.style.setProperty("--brand-edge", "var(--color-border-strong)");
      // A preview must not pick up the edge of the page around it.
      else if (element) root.style.setProperty("--brand-edge", "transparent");
    };
    apply();
    dark.addEventListener("change", apply);
    return () => {
      dark.removeEventListener("change", apply);
    };
    // The edge depends on the surface colour, which changes with the theme.
  }, [primary, highlight, element, theme]);
}
