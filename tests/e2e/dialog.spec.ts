import { expect, test, type Page } from "@playwright/test";
import { main, open, startSignedIn } from "./helpers";

const people = async (page: Page) => {
  await startSignedIn(page, "company");
  await open(page, "/company/people");
  await page.waitForTimeout(900); // The panels rise when the page opens.
};
const edit = (page: Page) => page.getByRole("button", { name: "Edit Jordan Pike" });
const dialog = (page: Page) => page.getByRole("dialog", { name: "Edit Jordan Pike" });

test("editing opens over the page, and nothing on it moves", async ({ page }) => {
  await people(page);
  await edit(page).scrollIntoViewIfNeeded();
  const table = page.getByRole("region", { name: "Everyone" });
  const before = await table.boundingBox();
  await edit(page).click();
  await expect(dialog(page)).toBeVisible();
  await expect(page.getByLabel("First name")).toBeFocused();
  expect(await table.boundingBox()).toEqual(before);
  await page.mouse.move(10, 400);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(300);
  expect(await table.boundingBox()).toEqual(before);
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(edit(page)).toBeFocused();
});

test("closing with changes asks first, and Tab stays inside", async ({ page }) => {
  await people(page);
  await edit(page).click();
  await page.getByLabel("First name").fill("Jo");
  await page.mouse.click(5, 5);
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByRole("button", { name: "Keep editing" }).click();
  await expect(page.getByLabel("First name")).toHaveValue("Jo");
  for (let press = 0; press < 25; press++) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest("[role=dialog]"))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Discard" }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(main(page)).toContainText("Jordan Pike");
  await edit(page).click();
  await expect(page.getByLabel("First name")).toHaveValue("Jordan");
  // Nothing has changed this time, so it closes at once.
  await page.mouse.click(5, 5);
  await expect(dialog(page)).toHaveCount(0);
});

for (const [width, height] of [[360, 640], [844, 390], [1360, 900]] as const)
  test(`the form fits, with its buttons in view, at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await people(page);
    await page.getByRole("button", { name: "Add a person" }).click();
    const box = page.getByRole("dialog", { name: "Add a person" });
    await expect(page.getByRole("button", { name: "Send invitation", exact: true })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 });
    await page.waitForTimeout(500);
    if (process.env["SHOTS"]) await page.screenshot({ path: `${process.env["SHOTS"]}/dialog-${width}.png` });
    const area = await box.boundingBox();
    expect(area && area.x >= 0 && area.y >= 0 && area.x + area.width <= width && area.y + area.height <= height).toBe(true);
    await page.getByRole("switch", { name: "Company admin" }).focus();
    await expect(page.getByRole("switch", { name: "Company admin" })).toBeInViewport({ ratio: 1 });
  });

for (const [role, path] of [["company", "/company/reports"], ["super", "/platform/overview"]] as const)
  test(`changing the dates keeps the charts up and the layout still on ${path}`, async ({ page }) => {
    await startSignedIn(page, role);
    await open(page, path);
    await expect(main(page)).toContainText("Jul 2026 to Dec 2026");
    await page.waitForTimeout(1200);
    const picker = page.getByRole("group", { name: "Date range" });
    const measure = async () => ({
      picker: await picker.boundingBox(),
      page: await page.evaluate(() => document.documentElement.scrollHeight),
    });
    const before = await measure();
    for (const [months, from] of [["3", "Oct 2026"], ["12", "Jan 2026"], ["6", "Jul 2026"]] as const) {
      const emptied = page.evaluate(async () => {
        let seen = false;
        const until = performance.now() + 900;
        while (performance.now() < until) {
          seen ||= [...document.querySelectorAll("main [role=status]")].some((item) => item.textContent.startsWith("Loading"));
          await new Promise(requestAnimationFrame);
        }
        return seen;
      });
      await page.getByRole("button", { name: `${months} months`, exact: true }).click();
      expect(await emptied, `${months} months emptied the page`).toBe(false);
      await expect(main(page)).toContainText(`${from} to Dec 2026`);
      await page.waitForTimeout(1300);
      expect(await measure(), `${months} months`).toEqual(before);
      // The first chart. Its table is closed, so it is found by its place.
      await expect(main(page).locator("details").first().locator("tbody tr")).toHaveCount(Number(months));
      if (process.env["SHOTS"])
        await page.screenshot({ path: `${process.env["SHOTS"]}/range-${role}-${months}.png`, fullPage: true });
    }
  });
