/**
 * Fixed colours for drawings only: avatars, recipe plates and the sky.
 * Interface colours come from src/styles/tokens.css. These do not change with dark mode or branding.
 */
export const avatarColours = ["#173F35", "#2C7965", "#55702F", "#4A6157"] as const;

export const plateColours = ["#2C7965", "#6E9A3C", "#C4DD8B", "#D9A24A", "#C4674B", "#EBD9A8", "#8C5A3C"] as const;

/** A barcode is always dark on white, so scanners can read it in dark mode too. */
export const barcodeColours = { bars: "#000000", paper: "#FFFFFF" } as const;

export const skyColours = {
  white: "#FFFFFF",
  shift: "#C4DD8B",
  shiftStripe: "#8FA69A",
  sleep: "#D3E3DA",
  sun: "#F4F9D6",
  moon: "#F3F8F3",
  moonCrater: "#C6D6CC",
  moonCraterLight: "#D3E0D8",
  hill: "rgb(6 24 19)",
  dayGlow: "236,245,178",
  nightGlow: "205,236,220",
  /** Behind the controls that sit on the sky, and the shade behind bottom sheets. */
  ink: "#081C17",
} as const;
