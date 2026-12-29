import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { open, startSignedIn } from "./helpers";

const DARK = "rgb(11, 22, 19)";
const LIGHT = "rgb(245, 247, 243)";
const choice = (page: Page, name: string) =>
  page.getByRole("group", { name: "Theme" }).getByRole("button", { name, exact: true });
const expectBackground = (page: Page, colour: string) =>
  expect(page.locator("body")).toHaveCSS("background-color", colour);
const radius = (page: Page) =>
  page.evaluate(() => parseFloat(document.documentElement.style.getPropertyValue("--reveal-radius")) || 0);

test("a chosen theme beats the device, survives a refresh and reaches other tabs", async ({ page, context }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await startSignedIn(page);
  await open(page, "/account");
  await expect(choice(page, "Match device")).toHaveAttribute("aria-pressed", "true");
  await expectBackground(page, LIGHT);
  const other = await context.newPage();
  await other.emulateMedia({ colorScheme: "light" });
  await open(other, "/account");

  await choice(page, "Dark").click();
  await expect(choice(page, "Dark")).toHaveAttribute("aria-pressed", "true");
  await expectBackground(page, DARK);
  await expectBackground(other, DARK);
  await expect(page.locator('meta[data-scheme="dark"]')).toHaveAttribute("media", "all");
  await expect(page.locator('meta[data-scheme="light"]')).toHaveAttribute("media", "not all");

  await page.reload();
  await expect(choice(page, "Dark")).toHaveAttribute("aria-pressed", "true");
  await expectBackground(page, DARK);

  await choice(page, "Match device").click();
  await expectBackground(page, LIGHT);
  await page.emulateMedia({ colorScheme: "dark" });
  await expectBackground(page, DARK);
  await choice(page, "Light").click();
  await expectBackground(page, LIGHT);
});

test("the chosen theme is on before the app loads", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await startSignedIn(page);
  await open(page, "/account");
  await choice(page, "Dark").click();
  await expectBackground(page, DARK);
  await page.route(/\.js$/, (route) => route.abort());
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator("#root")).toBeEmpty();
  await expectBackground(page, DARK);
});

test("the new colours spread out from the button, and quick changes end on the last choice", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await startSignedIn(page);
  await open(page, "/account");
  await page.waitForTimeout(1200);
  const sizes = await choice(page, "Dark").evaluate(async (button: HTMLElement) => {
    button.click();
    const seen: number[] = [];
    const until = performance.now() + 900;
    while (performance.now() < until) {
      await new Promise(requestAnimationFrame);
      seen.push(parseFloat(document.documentElement.style.getPropertyValue("--reveal-radius")) || 0);
    }
    return seen;
  });
  expect(new Set(sizes).size).toBeGreaterThan(5);
  expect([...sizes].sort((a, b) => a - b)).toEqual(sizes);
  const animating = () => page.evaluate(() => document.getAnimations().some((item) => "animationName" in item && item.animationName === "hold"));
  await expect.poll(animating).toBe(false);

  await choice(page, "Light").click();
  await choice(page, "Dark").click();
  await choice(page, "Light").click();
  await expect(choice(page, "Light")).toHaveAttribute("aria-pressed", "true");
  await expectBackground(page, LIGHT);
  await expect.poll(animating).toBe(false);
});

test("with reduced motion the colours change at once", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await startSignedIn(page);
  await open(page, "/account");
  await choice(page, "Dark").click();
  await expectBackground(page, DARK);
  expect(await radius(page)).toBe(0);
});

for (const [device, theme] of [["light", "Dark"], ["dark", "Light"]] as const)
  test(`${theme} on a ${device} device passes accessibility checks`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: device, reducedMotion: "reduce" });
    await startSignedIn(page);
    for (const width of [1360, 360]) {
      await page.setViewportSize({ width, height: 844 });
      await open(page, "/account");
      await choice(page, theme).click();
      await page.waitForTimeout(1200);
      if (process.env["SHOTS"])
        await page.screenshot({ path: `${process.env["SHOTS"]}/appearance-${theme}-${width}.png`, fullPage: true });
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect.soft(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`)).toEqual([]);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(extra, `${width}px`).toBeLessThanOrEqual(0);
    }
  });
