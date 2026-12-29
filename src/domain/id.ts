import type { Id } from "./types";

/** `crypto.randomUUID` is missing when the app is opened from a phone over plain HTTP, so this doesn't use it. */
export const newId = (): Id =>
  [...crypto.getRandomValues(new Uint8Array(12))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
