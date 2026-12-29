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

/** Left-hand patterns. The others are made from these. */
const patterns = [
  "0001101",
  "0011001",
  "0010011",
  "0111101",
  "0100011",
  "0110001",
  "0101111",
  "0111011",
  "0110111",
  "0001011",
] as const;
/** The first digit isn't drawn. It decides which of the next six are turned around. */
const turned = ["000000", "001011", "001101", "001110", "010011", "011001", "011100", "010101", "010110", "011010"];
const invert = (bits: string) => bits.replace(/./g, (bit) => (bit === "1" ? "0" : "1"));

/** The 95 bars and gaps of an EAN-13 barcode, as 1 and 0. */
export function barcodeBars(code: string): string {
  const pattern = (index: number) => patterns[Number(code[index])] ?? "";
  const left = [1, 2, 3, 4, 5, 6].map((index) =>
    turned[Number(code[0])]?.[index - 1] === "1" ? [...invert(pattern(index))].reverse().join("") : pattern(index),
  );
  const right = [7, 8, 9, 10, 11, 12].map((index) => invert(pattern(index)));
  return `101${left.join("")}01010${right.join("")}101`;
}
