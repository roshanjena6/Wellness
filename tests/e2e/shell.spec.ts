import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Role } from "../../src/domain/types";
import { changeRole, open, startSignedIn, title } from "./helpers";

test.beforeEach(async ({ page }) => {
  await startSignedIn(page);
});


const pages: [path: string, title: string][] = [
  ["/today", "You’re on shift, Jordan"],
  ["/train", "Train"],
  ["/train/programs", "Train"],
  ["/train/exercises", "Train"],
  ["/train/history", "Train"],
  ["/eat", "Eat"],
  ["/eat/plans", "Eat"],
  ["/eat/recipes", "Eat"],
  ["/eat/targets", "Eat"],
  ["/challenges", "Challenges"],
  ["/community", "Community"],
  ["/documents", "Documents"],
  ["/you", "You"],
  ["/company/people", "People"],
  ["/company/groups", "Groups"],
  ["/company/reports", "Reports"],
  ["/company/challenges", "Challenges"],
  ["/company/documents", "Documents"],
  ["/company/announcements", "Announcements"],
  ["/company/branding", "Branding"],
  ["/company/activity", "Activity"],
  ["/coach/programs", "Programs"],
  ["/coach/exercises", "Exercises"],
  ["/coach/recipes", "Recipes"],
  ["/coach/meal-plans", "Meal plans"],
  ["/platform/overview", "Overview"],
  ["/platform/companies", "Companies"],
  ["/platform/people", "People"],
  ["/platform/challenges", "Challenges"],
  ["/platform/moderation", "Moderation"],
  ["/platform/documents", "Documents"],
  ["/platform/announcements", "Announcements"],
  ["/platform/audit", "Audit log"],
  ["/notifications", "Notifications"],
  ["/account", "Your account"],
  ["/set-password/example", "WorkWell"],
  ["/demo/whats-real", "What’s real in this prototype"],
  ["/demo/inbox", "Demo inbox"],
  ["/nothing-here", "Page not found"],
];

test("every address opens its page without errors or outside requests", async ({ page, baseURL }) => {
  test.setTimeout(60_000);
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("request", (request) => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith(baseURL ?? "")) problems.push(request.url());
  });
  await open(page, "/today");
  for (const [path, name] of pages) {
    const role = ({ company: "company", coach: "coach", platform: "super" } as Record<string, Role>)[path.split("/")[1] ?? ""];
    await changeRole(page, role ?? "employee");
    await page.goto(path);
    // The address stays, so the page did not send them somewhere else.
    if (!["/train", "/eat"].includes(path)) await expect(page).toHaveURL(path);
    await expect(title(page), path).toHaveAccessibleName(name);
  }
  expect(problems).toEqual([]);
});

test("the first address goes to the first page and tabs keep their address", async ({ page }) => {
  await open(page, "/");
  await expect(page).toHaveURL("/today");
  await page.getByRole("link", { name: "Eat" }).click();
  await expect(page).toHaveURL("/eat/log");
  await page.getByRole("link", { name: "Recipes" }).click();
  await expect(page).toHaveURL("/eat/recipes");
  await page.goBack();
  await expect(page).toHaveURL("/eat/log");
});

test("changing page moves focus to the title, but the first page does not", async ({ page }) => {
  await open(page, "/today");
  await expect(title(page)).not.toBeFocused();
  await page.getByRole("link", { name: "Challenges", exact: true }).click();
  await expect(title(page)).toBeFocused();
});

test("the role list changes the menu and the first page", async ({ page }) => {
  await open(page, "/today");
  await page.getByRole("button", { name: /^Role/ }).click();
  await page.getByRole("option", { name: /Coach/ }).click();
  await expect(page).toHaveURL("/coach/programs");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link")).toHaveCount(4);
  await expect(page.getByText("WorkWell content")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Company/ })).toHaveCount(0);
});

test("moving the clock changes the greeting and the sky", async ({ page }) => {
  await open(page, "/today");
  await page.getByRole("button", { name: "+6 hours" }).click();
  await expect(title(page)).toHaveAccessibleName("Good morning, Jordan");
  await expect(page.getByRole("img", { name: /It is now 7:20 am/ })).toBeAttached();
  await page.getByRole("button", { name: "+6 hours" }).click();
  await page.getByRole("button", { name: "+6 hours" }).click();
  await expect(page.getByText("A new wellness day has started")).toBeVisible();
});

test("the menu choice is remembered", async ({ page }) => {
  await open(page, "/today");
  await page.getByRole("button", { name: "Collapse menu" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Expand menu" })).toBeVisible();
});

test("the company can be changed from the demo panel on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/today");
  await page.getByRole("button", { name: "Demo controls" }).click();
  await page.getByRole("button", { name: /^Company/ }).click();
  await page.getByRole("option", { name: /Harbourline/ }).click();
  await expect(page.getByRole("dialog", { name: "Demo controls" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, includeHidden: true })).toHaveAccessibleName("You’re on shift, Tess");
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Demo controls" })).toBeFocused();
});

for (const width of [360, 390, 768, 1024])
  test(`nothing scrolls sideways or is cut off at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/today", "/eat/log", "/account", "/set-password/example", "/demo/whats-real", "/dev/components"]) {
      await open(page, path);
      if (path === "/dev/components") await expect(page.getByRole("heading", { name: "Icons" })).toBeAttached();
      const result = await page.evaluate(() => {
        const sky = document.querySelector("header")?.getBoundingClientRect();
        return {
          extra: document.documentElement.scrollWidth - window.innerWidth,
          cutOff: [...document.querySelectorAll("header button, header a")]
            .filter((item) => item.getClientRects().length)
            .filter((item) => {
              const box = item.getBoundingClientRect();
              return !sky || box.left < sky.left || box.right > sky.right;
            })
            .map((item) => item.getAttribute("aria-label") ?? item.textContent),
        };
      });
      expect.soft(result, path).toEqual({ extra: 0, cutOff: [] });
    }
  });

for (const colorScheme of ["light", "dark"] as const)
  for (const width of [1360, 390])
    test(`accessibility checks pass in ${colorScheme} at ${width}px`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 844 });
      for (const path of ["/today", "/eat/log", "/dev/components"]) {
        await open(page, path);
        if (path === "/dev/components") await expect(page.getByRole("heading", { name: "Icons" })).toBeAttached();
        // The title fades in even with reduced motion.
        await page.waitForTimeout(1200);
        const { violations } = await new AxeBuilder({ page }).analyze();
        const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html.slice(0, 120)).join(" | ")}`);
        expect.soft(found, path).toEqual([]);
      }
    });

test("a page that can’t load says so, keeps the menu, and opens on Try again", async ({ page }) => {
  await open(page, "/train/program");
  const historyCode = /HistoryPage/;
  await page.route(historyCode, (route) => route.abort());
  await page.getByRole("link", { name: "History" }).click();
  await expect(page.getByRole("heading", { name: "This page didn’t load" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  await page.unroute(historyCode);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "Your history" })).toBeVisible();
});
