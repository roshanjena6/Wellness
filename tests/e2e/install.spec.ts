import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { checkLayout, logFood, main, open, saved, startSignedIn, startWith } from "./helpers";

const visited = (page: Page, visits: number) =>
  page.addInitScript((count) => {
    if (sessionStorage.getItem("set install")) return;
    sessionStorage.setItem("set install", "yes");
    localStorage.setItem("workwell:install", JSON.stringify({ visits: count, closedAt: null }));
  }, visits);
/** What Chrome does when the app can be installed. */
const offerInstall = (page: Page) =>
  page.evaluate(() => {
    const offer = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
      prompt: () => {
        document.documentElement.dataset["asked"] = "yes";
        return Promise.resolve();
      },
      userChoice: Promise.resolve({ outcome: "accepted" }),
    });
    window.dispatchEvent(offer);
  });
const card = (page: Page) => page.getByRole("heading", { name: "Install WorkWell" });

test("the install card waits for the second visit, and asks the browser", async ({ page }) => {
  await startSignedIn(page);
  await open(page);
  await offerInstall(page);
  await expect(main(page).getByRole("heading", { name: "Logged so far" })).toBeVisible();
  await expect(card(page)).toHaveCount(0);
  await page.evaluate(() => {
    sessionStorage.removeItem("workwell:visit");
  });
  await page.reload();
  await offerInstall(page);
  await expect(card(page)).toBeVisible();
  await page.getByRole("button", { name: "Install", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-asked", "yes");
  await expect(card(page)).toHaveCount(0);
});

test("closing it hides it on Today and keeps it in Your account", async ({ page }) => {
  await startSignedIn(page);
  await visited(page, 3);
  await open(page);
  await offerInstall(page);
  await page.getByRole("button", { name: "Not now" }).click();
  await expect(card(page)).toHaveCount(0);
  await page.reload();
  await offerInstall(page);
  await expect(main(page).getByRole("heading", { name: "Logged so far" })).toBeVisible();
  await expect(card(page)).toHaveCount(0);
  await page.getByRole("link", { name: /Your account/ }).click();
  await expect(card(page)).toBeVisible();
});

test("the sign-in page never shows it", async ({ page }) => {
  await visited(page, 3);
  await open(page, "/login");
  await offerInstall(page);
  await expect(card(page)).toHaveCount(0);
});

test.describe("on an iPhone", () => {
  test.use({
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Safari/604.1",
    viewport: { width: 390, height: 844 },
  });
  test("shows the steps, warns about data, and exports it", async ({ page }) => {
    await startSignedIn(page);
    await visited(page, 3);
    await open(page);
    const popup = page.getByRole("dialog", { name: "Install WorkWell" });
    await expect(popup).toContainText("Can’t find it? Open this page in Safari.");
    await expect(popup.getByRole("listitem")).toHaveCount(3);
    await popup.getByRole("button", { name: "Got it" }).click();
    await expect(popup).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Add WorkWell to your Home Screen" })).toBeVisible();
    await expect(main(page).getByRole("listitem").filter({ hasText: /^Tap / })).toHaveText([
      "Tap Share.",
      "Tap Add to Home Screen.",
      "Tap Add.",
    ]);
    await expect(page.getByText("What you’ve logged in this browser won’t move across.")).toBeVisible();
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export my data" }).click();
    expect((await download).suggestedFilename()).toBe("workwell-my-data.json");
  });
});

test.describe("on an Android phone", () => {
  test.use({
    userAgent: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36",
    viewport: { width: 390, height: 844 },
  });
  const popup = (page: Page) => page.getByRole("dialog", { name: "Install WorkWell" });
  const nextVisit = async (page: Page) => {
    await page.evaluate(() => {
      sessionStorage.removeItem("workwell:visit");
    });
    await page.reload();
  };
  test("a pop-up asks on every visit until it is installed", async ({ page }) => {
    await open(page, "/login");
    // The browser hasn't offered yet, so it shows how.
    await expect(popup(page).getByRole("listitem")).toHaveText([
      "Open your browser’s menu.",
      "Tap Install app or Add to Home screen.",
      "Tap Install.",
    ]);
    await page.waitForTimeout(500);
    if (process.env["SHOTS"]) await page.screenshot({ path: `${process.env["SHOTS"]}/popup-steps.png` });
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);
    await offerInstall(page);
    await expect(popup(page).getByRole("listitem")).toHaveCount(0);
    if (process.env["SHOTS"]) await page.screenshot({ path: `${process.env["SHOTS"]}/popup-offer.png` });
    await popup(page).getByRole("button", { name: "Not now" }).click();
    await expect(popup(page)).toHaveCount(0);

    // A refresh is the same visit.
    await page.reload();
    await expect(page.getByLabel("Work email")).toBeVisible();
    await page.waitForTimeout(1500);
    await expect(popup(page)).toHaveCount(0);

    await nextVisit(page);
    await expect(popup(page)).toBeVisible();
    await offerInstall(page);
    await popup(page).getByRole("button", { name: "Install", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-asked", "yes");
    await expect(popup(page)).toHaveCount(0);
    await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
    await nextVisit(page);
    await expect(page.getByLabel("Work email")).toBeVisible();
    await page.waitForTimeout(1500);
    await expect(popup(page)).toHaveCount(0);
  });
});

test("computers don’t get the pop-up", async ({ page }) => {
  await open(page, "/login");
  await offerInstall(page);
  await page.waitForTimeout(1500);
  await expect(page.getByRole("dialog", { name: "Install WorkWell" })).toHaveCount(0);
});

test("exported data imports on another device, and a damaged file is refused", async ({ browser }) => {
  const first = await (await browser.newContext()).newPage();
  await startWith(first, (data) => {
    const profile = data.profiles["profile-a"];
    if (profile) profile.foodLog = profile.foodLog.slice(0, 3);
  });
  await startSignedIn(first, "employee", "jordan");
  await open(first, "/account");
  const download = first.waitForEvent("download");
  await first.getByRole("button", { name: "Export my data" }).click();
  const content = readFileSync(await (await download).path());

  const second = await (await browser.newContext()).newPage();
  await startSignedIn(second, "employee", "jordan");
  await open(second, "/account");
  const choose = (buffer: Buffer) =>
    second.getByLabel("Import my data").setInputFiles({ name: "data.json", mimeType: "application/json", buffer });
  await choose(content.subarray(0, 500));
  await expect(second.getByRole("alert")).toContainText("damaged");
  await choose(content);
  const question = second.getByRole("group", { name: "Check this import" });
  await expect(question).toContainText(/Foods logged: \d+ now, 3 after/);
  await question.getByRole("button", { name: "Keep what’s here" }).click();
  expect((await saved(second)).profiles["profile-a"]?.foodLog.length).toBeGreaterThan(3);
  await choose(content);
  await question.getByRole("button", { name: "Replace my data" }).click();
  await expect(second.getByText("Your data is imported")).toBeVisible();
  expect((await saved(second)).profiles["profile-a"]?.foodLog).toHaveLength(3);
});

test("says when it is offline, and holds outside links", async ({ page, context }) => {
  await startWith(page, (data) => {
    for (const exercise of data.exercises) exercise.videoUrl = "https://video.example/watch";
  });
  await startSignedIn(page);
  await open(page, "/train/exercises");
  const label = page.getByText("Offline", { exact: true });
  await expect(label).toHaveCount(0);
  await main(page).getByRole("button", { expanded: false }).first().click();
  await context.setOffline(true);
  await expect(label).toBeVisible();
  await page.getByRole("link", { name: /Watch the video/ }).first().click();
  await expect(page.getByRole("alert")).toContainText("You’re offline");
  await expect(page.getByRole("alert")).toContainText("This opens when you’re connected.");
  expect(context.pages()).toHaveLength(1);
  await context.setOffline(false);
  await expect(label).toHaveCount(0);
});

test("says when the browser won’t protect saved data, and counts unread on the app icon", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.storage.persist = () => Promise.resolve(false);
    navigator.storage.persisted = () => Promise.resolve(false);
    navigator.setAppBadge = (count) => {
      document.documentElement.dataset["badge"] = String(count);
      return Promise.resolve();
    };
  });
  await startSignedIn(page);
  await open(page, "/account");
  await expect(page.getByText(/WorkWell uses about [\d.]+ [KM]B/)).toBeVisible();
  const warning = page.getByText("This browser may clear your saved data", { exact: false });
  await expect(warning).toHaveCount(0);
  const unread = /(\d+) unread/.exec(
    (await page.getByRole("link", { name: /^Notifications/ }).getAttribute("aria-label")) ?? "",
  )?.[1];
  if (unread !== "0") await expect(page.locator("html")).toHaveAttribute("data-badge", unread ?? "");
  await open(page, "/eat/log");
  await logFood(page);
  await open(page, "/account");
  await expect(warning).toBeVisible();
});

checkLayout("employee", "/account", async (page) => {
  await page.evaluate(() => {
    localStorage.setItem("workwell:install", JSON.stringify({ visits: 3, closedAt: null }));
  });
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await offerInstall(page);
  await expect(card(page)).toBeVisible();
  // Shows the Offline label too, without cutting off the next page load.
  await page.evaluate(() => {
    Object.defineProperty(navigator, "onLine", { value: false });
    window.dispatchEvent(new Event("offline"));
  });
  await expect(page.getByText("Offline", { exact: true })).toBeVisible();
});
