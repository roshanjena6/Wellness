/// <reference types="node" />
import { globSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

const files = Object.fromEntries(
  globSync("src/**/*.{ts,tsx,css}").map((path) => [path.replaceAll("\\", "/"), readFileSync(path, "utf8")]),
);

/** The only files that may hold colour codes, besides data and the colour rules themselves. */
const allowed = [/styles\/tokens\.css$/, /illustration-palette\.ts$/, /domain\/branding(\.test)?\.ts$/, /\.test\.tsx?$/];
/** Example text and starting values that a person types or sees, not styling. */
const examples = /Enter a HEX colour, such as #2C7965|"#000000"|useState\("#\w+"\)/g;

it("keeps colour codes out of components and styles", () => {
  const offenders = Object.entries(files)
    .filter(([path]) => !allowed.some((pattern) => pattern.test(path)))
    .filter(([, text]) => /#(?:[\da-f]{6}|[\da-f]{3})\b/i.test(text.replace(examples, "")))
    .map(([path]) => path);
  expect(Object.keys(files).length).toBeGreaterThan(20);
  expect(offenders).toEqual([]);
});
