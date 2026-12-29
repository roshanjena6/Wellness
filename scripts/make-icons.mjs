// Draws the app icons in public/icons from public/favicon.svg. Run it again only when the mark changes:
// node scripts/make-icons.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const mark = read("../public/favicon.svg");
const paths = JSON.parse(read("../src/components/icons.json"));
const background = /<rect[^>]*fill="([^"]+)"/.exec(mark)[1];
const accent = /stroke="([^"]+)"/.exec(mark)[1];
const drawing = mark.replace(/^<svg[^>]*>/, "").replace("</svg>", "");
const square = drawing.replace(/ rx="\d+"/, "");
const svg = (inside) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${inside}</svg>`;
const shortcut = (name) =>
  svg(
    `<rect width="32" height="32" rx="9" fill="${background}"/><path transform="translate(5 5) scale(.917)" d="${paths[name]}" fill="none" stroke="${accent}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  );
// Android may cut a maskable icon to a circle, so the mark is smaller there. iPhone rounds the corners itself.
const inset = svg(
  `<rect width="32" height="32" fill="${background}"/><g transform="translate(16 16) scale(.8) translate(-16 -16)">${square.replace(/<rect[^>]*>/, "")}</g>`,
);
const icons = [
  ["icon-192", 192, mark],
  ["icon-512", 512, mark],
  ["icon-maskable-512", 512, inset],
  ["apple-touch-icon-180", 180, svg(square)],
  ["shortcut-food-96", 96, shortcut("eat")],
  ["shortcut-workout-96", 96, shortcut("train")],
];

const folder = new URL("../public/icons/", import.meta.url);
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
for (const [name, size, drawn] of icons) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${drawn}`);
  writeFileSync(new URL(`${name}.png`, folder), await page.screenshot({ omitBackground: true }));
}
await browser.close();
