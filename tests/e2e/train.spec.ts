import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type { AppData } from "../../src/domain/types";
import { open, startSignedIn, startWith } from "./helpers";

const profileOf = (data: AppData) => {
  const profile = data.profiles["profile-a"];
  if (!profile) throw new Error("No profile");
  return profile;
};
const rows = (page: Page) => page.getByRole("button", { name: /^Delete / });
const programNames = (page: Page) => page.getByRole("list", { name: "Programs" }).getByRole("heading", { level: 2 });

test.beforeEach(async ({ page }) => {
  await startSignedIn(page);
});

test("logs an exercise, shows it as logged and keeps it after a refresh", async ({ page }) => {
  await open(page, "/train/program");
  await page.getByRole("button", { name: "Open Goblet squat" }).click();
  await expect(page.getByLabel("Sets")).toHaveValue("3");
  await expect(page.getByLabel("Reps")).toHaveValue("10");
  await page.getByLabel("Weight (kg)").fill("17.5");
  await page.getByLabel("Notes").fill("Felt strong");
  await page.getByRole("button", { name: "Log exercise" }).click();
  await expect(page.getByText("Goblet squat logged", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open Goblet squat" })).toBeFocused();
  await expect(page.getByRole("heading", { name: "Goblet squat Logged" })).toBeVisible();
  await expect(page.getByRole("img", { name: /Workouts logged: .*today/ })).toBeVisible();

  await page.getByRole("link", { name: "History" }).click();
  await expect(page).toHaveURL("/train/history");
  await page.reload();
  const first = page.getByRole("row").nth(1);
  await expect(first).toContainText("Goblet squat");
  await expect(first).toContainText("3 × 10, 17.5 kg");
  await expect(first).toContainText("Tue 29 Dec, 1:20 am");
  await expect(first).toContainText("Felt strong");
  await expect(page.getByText("21 entries over 8 wellness days")).toBeVisible();
});

test("starts a plank with minutes, and says what is missing without clearing the form", async ({ page }) => {
  await open(page, "/train/program");
  await page.getByRole("button", { name: "Open Plank" }).click();
  await expect(page.getByLabel("Minutes")).toHaveValue("3");
  await expect(page.getByLabel("Sets")).toHaveValue("");
  await page.getByLabel("Minutes").fill("");
  await page.getByLabel("Notes").fill("Keep this");
  await page.getByRole("button", { name: "Log exercise" }).click();
  await expect(page.getByRole("alert")).toContainText("Workout not saved");
  await expect(page.getByRole("alert")).toContainText("Enter sets and reps, minutes or distance");
  await expect(page.getByLabel("Sets")).toBeFocused();
  await expect(page.getByLabel("Notes")).toHaveValue("Keep this");
});

test("logs for an earlier day once, and refuses the same entry again", async ({ page }) => {
  await open(page, "/train/program");
  const log = async () => {
    await page.getByRole("button", { name: "Open Push-up" }).click();
    await expect(page.getByLabel("When").getByRole("option")).toHaveCount(14);
    await page.getByLabel("When").selectOption("Friday 25 Dec");
    await page.getByRole("button", { name: "Log exercise" }).click();
  };
  await log();
  await expect(page.getByText("Push-up logged for Friday 25 Dec")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Push-up Logged" })).toHaveCount(0);
  await log();
  await expect(page.getByRole("alert")).toContainText("You’ve already logged this. Edit it in your history instead.");
  await page.getByRole("link", { name: "History" }).click();
  await expect(page.getByText("21 entries over 8 wellness days")).toBeVisible();
});

test("edits in a dialog and deletes, and both survive a refresh", async ({ page }) => {
  await open(page, "/train/history");
  await page.getByRole("button", { name: "Edit Plank, Sun 27 Dec" }).click();
  await page.getByLabel("Minutes").fill("601");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("alert")).toContainText("Enter 600 minutes or fewer");
  await page.getByLabel("Minutes").fill("4");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Changes saved")).toBeVisible();
  await page.getByRole("button", { name: "Delete Push-up, Sun 27 Dec" }).click();
  await expect(page.getByText("Exercise deleted")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your history" })).toBeFocused();
  await page.reload();
  await expect(page.getByText("19 entries over 7 wellness days")).toBeVisible();
  await expect(page.getByRole("row", { name: /Plank 4 min Sun 27 Dec/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete Push-up, Sun 27 Dec" })).toHaveCount(0);
});

test("pages through 250 entries", async ({ page }) => {
  await startWith(page, (data) => {
    const start = Date.parse("2026-12-27T06:30:00Z");
    profileOf(data).workoutLog = Array.from({ length: 250 }, (_, index) => {
      const loggedAt = new Date(start - index * 6 * 3_600_000).toISOString();
      return {
        id: `w${index}`,
        exerciseId: index % 5 ? "squat" : "plank",
        sets: 0,
        reps: 0,
        weightKg: 0,
        minutes: index + 1,
        distanceKm: 0,
        notes: "",
        loggedAt,
        wellnessDay: loggedAt.slice(0, 10),
      };
    });
  });
  await open(page, "/train/history");
  await expect(page.getByText("Showing 1 to 10 of 250 entries")).toBeVisible();
  await expect(rows(page)).toHaveCount(10);
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Showing 11 to 20 of 250 entries")).toBeVisible();
  await expect(page.getByRole("cell", { name: "11 min", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Page 25" }).click();
  await expect(page.getByRole("button", { name: "Next" })).toBeDisabled();
  await expect(page.getByRole("cell", { name: "250 min" })).toBeVisible();

  await page.getByLabel("Rows on each page").selectOption("50 a page");
  await expect(page.getByText("Showing 1 to 50 of 250 entries")).toBeVisible();
  await expect(rows(page)).toHaveCount(50);
  await page.getByRole("button", { name: "Page 2", exact: true }).click();
  await page.getByLabel("Exercise").selectOption("Plank");
  await expect(page.getByText("Showing all 50 entries")).toBeVisible();

  // The size is remembered after a refresh. The page and filter are not.
  await page.reload();
  await expect(page.getByText("Showing 1 to 50 of 250 entries")).toBeVisible();
});

test("deleting the last entry on a page goes back a page, and the very last shows the empty state", async ({ page }) => {
  await startWith(page, (data) => {
    const profile = profileOf(data);
    profile.workoutLog = profile.workoutLog.slice(0, 11);
  });
  await open(page, "/train/history");
  await page.getByRole("button", { name: "Next" }).click();
  await expect(rows(page)).toHaveCount(1);
  await rows(page).click();
  await expect(page.getByText("Showing all 10 entries")).toBeVisible();
  for (let left = 10; left > 0; left--) {
    await expect(rows(page)).toHaveCount(left);
    await rows(page).first().click();
  }
  await expect(page.getByRole("heading", { name: "No workouts yet" })).toBeVisible();
  await page.getByRole("link", { name: "Open my program" }).click();
  await expect(page).toHaveURL("/train/program");
});

test("pauses, keeps it after a refresh, and resumes", async ({ page }) => {
  await open(page, "/train/program");
  await page.getByRole("button", { name: "Pause program" }).click();
  await expect(page.getByRole("heading", { name: "Paused" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Resume program" }).click();
  await expect(page.getByRole("heading", { name: "This session" })).toBeVisible();
});

test("a person without a program can find, sort and start one", async ({ page }) => {
  await startWith(page, (data) => {
    profileOf(data).programId = null;
  });
  await open(page, "/train/program");
  await page.getByRole("link", { name: "Browse programs" }).click();
  const names = programNames(page);
  await expect(names).toHaveCount(5);
  await page.getByLabel("Sort by").selectOption("A to Z");
  await expect(names.first()).toHaveText("Back and hips for drivers");

  await page.getByRole("button", { name: "Dumbbells" }).click();
  await expect(page.getByText("2 programs of 5")).toBeVisible();
  await page.getByLabel("Search programs").fill("cat-cow");
  await expect(names).toHaveText(["Back and hips for drivers"]);
  await page.getByRole("button", { name: "Advanced" }).click();
  await expect(page.getByRole("heading", { name: "No programs match" })).toBeVisible();
  await page.getByRole("button", { name: "Clear search and filters" }).last().click();
  await expect(names).toHaveCount(5);
  await expect(page.getByLabel("Search programs")).toBeFocused();

  await page.getByRole("button", { name: "Details of Unwind after nights" }).click();
  await expect(page.getByRole("heading", { name: "Hip flexor stretch" })).toBeVisible();
  await page.getByRole("button", { name: "Start Unwind after nights" }).click();
  await expect(page.getByText("Program started")).toBeVisible();
  await page.getByRole("link", { name: "Open your program" }).click();
  await expect(page.getByRole("heading", { name: "Unwind after nights" })).toBeVisible();
});

test("cards view is remembered, and 8 programs show on a page", async ({ page }) => {
  await startWith(page, (data) => {
    const [first] = data.programs;
    if (first)
      for (let extra = 1; extra <= 4; extra++) data.programs.push({ ...first, id: `x${extra}`, title: `Extra ${extra}` });
  });
  await open(page, "/train/programs");
  const names = programNames(page);
  await expect(names).toHaveCount(8);
  await page.getByRole("button", { name: "Cards view" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Cards view" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Start program: Break-room movement" }).click();
  await expect(names.first()).toHaveText("Break-room movement");
  await expect(page.getByRole("button", { name: "Details of Break-room movement" })).toBeFocused();
  await expect(page.getByRole("button", { name: "Start program: Break-room movement" })).toHaveCount(0);
  await page.getByRole("button", { name: "Next" }).click();
  await expect(names).toHaveText(["Extra 4"]);
  await page.getByRole("button", { name: "Details of Extra 4" }).click();
  await expect(page.getByRole("button", { name: "Play Goblet squat demonstration" })).toBeVisible();
});

test("exercises filter by muscle group, play, and link to a video", async ({ page }) => {
  await startWith(page, (data) => {
    const cat = data.exercises.find((exercise) => exercise.id === "cat");
    if (cat) cat.videoUrl = "https://video.example/cat-cow";
  });
  await open(page, "/train/exercises");
  const list = page.getByRole("list", { name: "Exercises" }).getByRole("listitem");
  await expect(list).toHaveCount(8);
  await page.getByLabel("Muscle group").selectOption("Back");
  await expect(list).toHaveCount(2);
  await expect(page.getByRole("link", { name: "Watch the video for Cat-cow" })).toHaveAttribute("target", "_blank");
  const body = page.getByRole("img", { name: "One-arm row movement" }).locator("path").nth(2);
  const still = await body.getAttribute("d");
  await page.getByRole("button", { name: "Play One-arm row demonstration" }).click();
  await expect(body).not.toHaveAttribute("d", still ?? "");
});

const tabs = ["program", "programs", "exercises", "history"];
/** Opens the row or details that each tab can show. */
const openSomething = async (page: Page, tab: string) => {
  if (tab === "exercises") return;
  await page.getByRole("button", { name: { program: /^Open Goblet/, programs: /^Details of Strong/ }[tab] ?? /^Edit / }).first().click();
};

for (const width of [360, 390, 768, 1024])
  test(`Train never scrolls sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const tab of tabs) {
      await open(page, `/train/${tab}`);
      await openSomething(page, tab);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect.soft(extra, tab).toBe(0);
    }
  });

for (const colorScheme of ["light", "dark"] as const)
  for (const width of [1360, 390])
    test(`Train passes accessibility checks in ${colorScheme} at ${width}px`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 844 });
      for (const tab of tabs) {
        await open(page, `/train/${tab}`);
        await openSomething(page, tab);
        // The title fades in even with reduced motion.
        await page.waitForTimeout(1200);
        const { violations } = await new AxeBuilder({ page }).analyze();
        const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html.slice(0, 120)).join(" | ")}`);
        expect.soft(found, tab).toEqual([]);
      }
    });
