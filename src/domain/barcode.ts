import type { Food } from "./types";

/** Weights 1 and 3 alternate from the left. */
export const checkDigit = (first12: string): number =>
  (10 - ([...first12].reduce((sum, digit, index) => sum + Number(digit) * (index % 2 ? 3 : 1), 0) % 10)) % 10;

/** A valid 13-digit code, or null. EAN-8 and UPC-A codes get leading zeros. */
export function normaliseBarcode(value: string): string | null {
  const digits = value.trim();
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(digits)) return null;
  const code = digits.padStart(13, "0");
  return checkDigit(code.slice(0, 12)) === Number(code[12]) ? code : null;
}

/** The person's own foods come first. */
export const findByBarcode = (
  code: string,
  ownFoods: readonly Food[],
  catalogue: readonly Food[],
): Food | null => [...ownFoods, ...catalogue].find((food) => food.barcode === code) ?? null;
