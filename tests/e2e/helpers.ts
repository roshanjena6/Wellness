import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type { AppData, Role } from "../../src/domain/types";

export const PASSWORD = "Shift2026!";
export const title = (page: Page) => page.getByRole("heading", { level: 1 });
export const open = async (page: Page, path = "/today") => {
  await page.goto(path);
  await expect(title(page)).toBeVisible();
};

const seed = () => JSON.parse(readFileSync("src/data/seed/seed-data.json", "utf8")) as AppData;

/** Saves something in the browser before the first page opens. Later loads keep what the app saved. */
const saveFirst = (page: Page, key: string, value: unknown) =>
  page.addInitScript(
    ([name, text]) => {
      if (sessionStorage.getItem(`set ${name}`)) return;
      sessionStorage.setItem(`set ${name}`, "yes");
      localStorage.setItem(name, text);
    },
    [key, JSON.stringify(value)] as const,
  );

/** Starts with changed sample data. */
export async function startWith(page: Page, change: (data: AppData) => void): Promise<void> {
  const data = seed();
  change(data);
  await saveFirst(page, "workwell:data", data);
}
export function personIn(data: AppData, id: string) {
  const person = data.people.find((item) => item.id === id);
  if (!person) throw new Error(`No person ${id}`);
  return person;
}

/** Starts signed in, for tests that are not about signing in. The reviewer has every role and company. */
export const startSignedIn = (page: Page, role: Role = "employee", personId = "rev", companyId = "a") =>
  saveFirst(page, "workwell:session", {
    personId,
    sessionVersion: 1,
    lastActiveAt: new Date().toISOString(),
    role,
    companyId,
  });

export async function signIn(page: Page, email: string, password = PASSWORD): Promise<void> {
  await page.getByLabel("Work email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}
export const changeRole = (page: Page, role: Role) =>
  page.evaluate((next) => {
    const saved = JSON.parse(localStorage.getItem("workwell:session") ?? "{}") as object;
    localStorage.setItem("workwell:session", JSON.stringify({ ...saved, role: next }));
  }, role);

/** The demo control for how charts load. */
export const chartData = async (page: Page, choice: RegExp) => {
  const demo = page.getByRole("button", { name: "Demo controls" });
  if ((await demo.getAttribute("aria-expanded")) === "false") await demo.click();
  await page.getByRole("button", { name: /^Chart data/ }).click();
  await page.getByRole("option", { name: choice }).click();
  await page.keyboard.press("Escape");
};

export const main = (page: Page) => page.getByRole("main");
/** Logs a food on the Eat page. */
export const logFood = async (page: Page) => {
  await page.getByLabel("Search foods").fill("muesli bar");
  await page.getByRole("button", { name: "Add Muesli bar" }).click();
  await page.getByRole("button", { name: "Log food" }).click();
};
/** What the app has saved in the browser. */
export const saved = async (page: Page): Promise<AppData> => {
  await page.waitForTimeout(500); // Saving waits 300 ms.
  return page.evaluate(() => JSON.parse(localStorage.getItem("workwell:data") ?? "{}") as unknown) as Promise<AppData>;
};

/** Checks one page for sideways scrolling at every width, and for accessibility in light and dark. */
export function checkLayout(role: Role, path: string, ready: (page: Page) => Promise<void> = async () => undefined): void {
  test(`${path} never scrolls sideways`, async ({ page }) => {
    await startSignedIn(page, role);
    for (const width of [360, 390, 768, 1024]) {
      await page.setViewportSize({ width, height: 844 });
      await open(page, path);
      await ready(page);
      const extra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(extra, `${width}px`).toBeLessThanOrEqual(0);
    }
  });
  for (const colorScheme of ["light", "dark"] as const)
    test(`${path} passes accessibility checks in ${colorScheme}`, async ({ page }) => {
      await startSignedIn(page, role);
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      for (const width of [1360, 390]) {
        await page.setViewportSize({ width, height: 900 });
        await open(page, path);
        await ready(page);
        // The panels fade in even with reduced motion.
        await page.waitForTimeout(1200);
        if (process.env["SHOTS"])
          await page.screenshot({
            path: `${process.env["SHOTS"]}/${path.replace(/\W/g, "")}-${colorScheme}-${width}.png`,
            fullPage: true,
          });
        const { violations } = await new AxeBuilder({ page }).analyze();
        const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`);
        expect.soft(found, `${width}px`).toEqual([]);
      }
    });
}
