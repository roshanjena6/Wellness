import { expect, test, type Page } from "@playwright/test";

const title = (page: Page) => page.getByRole("heading", { level: 1 });
const open = async (page: Page, path = "/today") => {
  await page.goto(path);
  await expect(title(page)).toBeVisible();
};

test("the clock and company survive a refresh", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /^Company/ }).click();
  await page.getByRole("option", { name: /Harbourline/ }).click();
  await page.getByRole("button", { name: "+6 hours" }).click();
  // Tess is in Perth, two hours behind Brisbane, and still on shift.
  const sky = page.getByRole("img", { name: /It is now 5:20 am/ });
  await expect(title(page)).toHaveAccessibleName("You’re on shift, Tess");
  await expect(sky).toBeAttached();
  await page.reload();
  await expect(sky).toBeAttached();
  await expect(title(page)).toHaveAccessibleName("You’re on shift, Tess");
});

test("damaged data is set aside, and the person is told once", async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    localStorage.setItem("workwell:data", "{damaged");
  });
  await page.reload();
  await expect(title(page)).toHaveAccessibleName("You’re on shift, Jordan");
  await expect(page.getByRole("alert")).toContainText("Saved data couldn’t be read");
  expect(await page.evaluate(() => localStorage.getItem("workwell:data:backup"))).toBe("{damaged");
  await page.reload();
  await expect(title(page)).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("another open tab picks up the clock", async ({ context }) => {
  const first = await context.newPage();
  const second = await context.newPage();
  await open(first);
  await open(second);
  await first.getByRole("button", { name: "+6 hours" }).click();
  await expect(title(second)).toHaveAccessibleName("Good morning, Jordan");
});
