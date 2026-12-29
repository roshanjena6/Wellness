import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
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
