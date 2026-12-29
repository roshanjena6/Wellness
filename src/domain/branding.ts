const WHITE = "#FFFFFF";
const BLACK = "#000000";

/** Accepts #RGB or #RRGGBB, with or without the #. Returns "#RRGGBB" or null. */
export function normaliseHex(value: string): string | null {
  const digits = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim())?.[1];
  if (!digits) return null;
  const full = digits.length === 3 ? [...digits].map((digit) => digit + digit).join("") : digits;
  return `#${full.toUpperCase()}`;
}

function luminance(hex: string): number {
  const channel = (start: number) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** WCAG contrast ratio between two #RRGGBB colours. */
export function contrastRatio(a: string, b: string): number {
  const first = luminance(a);
  const second = luminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

/** White or black, whichever reads better on the colour. */
export const textColourOn = (hex: string): string =>
  contrastRatio(hex, WHITE) >= contrastRatio(hex, BLACK) ? WHITE : BLACK;

/** A brand colour needs an outline when it is hard to tell from the surface. */
export const needsEdge = (hex: string, surface: string): boolean =>
  contrastRatio(hex, normaliseHex(surface) ?? WHITE) < 3;

/** What a company starts with, until it chooses its own. */
export const NEW_COMPANY_COLOURS = { primary: "#2C7965", highlight: "#C4DD8B" } as const;

/** Said when saving. While typing, the field says so itself. */
export const NOT_A_COLOUR = "Enter a valid HEX colour, such as #2C7965";

export function contrastHint(hex: string): string {
  const text = textColourOn(hex);
  return `${text === WHITE ? "White" : "Black"} text on this colour has ${contrastRatio(hex, text).toFixed(1)}:1 contrast`;
}

export const initialsOf = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();
