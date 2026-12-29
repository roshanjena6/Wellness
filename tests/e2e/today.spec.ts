import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { open, personIn, startSignedIn, startWith, title } from "./helpers";

const panel = (page: Page, name: string) => page.locator("section").filter({ has: page.getByRole("heading", { name, exact: true }) });
const chart = (page: Page, name: string) => page.getByRole("group", { name: new RegExp(`^${name}`) });
const chartData = async (page: Page, choice: RegExp) => {
  const demo = page.getByRole("button", { name: "Demo controls" });
  if ((await demo.getAttribute("aria-expanded")) === "false") await demo.click();
  await page.getByRole("button", { name: /^Chart data/ }).click();
  await page.getByRole("option", { name: choice }).click();
  await page.keyboard.press("Escape");
};
const moveClock = async (page: Page, times: number) => {
  for (let index = 0; index < times; index++) await page.getByRole("button", { name: "+6 hours" }).click();
};

test("Today’s numbers come from the logs", async ({ page }) => {
  await startSignedIn(page);
  await open(page);
  const energy = panel(page, "Energy");
  await expect(energy).toContainText("1,815 Cal left in your estimate for this wellness day.");
  await expect(energy).toContainText("Cal of 2,200");
  await expect(energy).toContainText("of 138 g");
  await expect(panel(page, "Strong before shift")).toContainText("sessions in the last seven days. Goal: 3.");
  await expect(panel(page, "Logged so far").getByRole("listitem")).toHaveText([
    /Flat white, full cream.*Before shift, 6:20 pm.*130 Cal/,
    /Rolled oats.*When you wake, 3:40 pm.*150 Cal/,
    /Banana.*When you wake, 3:40 pm.*105 Cal/,
  ]);
  await expect(panel(page, "December movement")).toContainText("points, and place 3 of 8. Ends 31 Dec.");
  await expect(panel(page, "Challenge completion")).toContainText("12 of 31 days with activity");
  await expect(panel(page, "Latest badge")).toContainText("Consistent food logging");
  await expect(page.getByRole("list", { name: "Suggested programs" }).getByRole("heading")).toHaveText([
    "Unwind after nights",
    "Break-room movement",
    "Back and hips for drivers",
  ]);
});

test("logging a workout and food changes the numbers, and the unit is remembered", async ({ page }) => {
  await startSignedIn(page);
  await open(page);
  await page.getByRole("link", { name: "Open workout" }).click();
  await page.getByRole("button", { name: "Open Goblet squat" }).click();
  await page.getByRole("button", { name: "Log exercise" }).click();
  await expect(page.getByText("Goblet squat logged", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Today" }).click();
  await expect(panel(page, "December movement")).toContainText("104");
  await expect(chart(page, "Sets completed")).toHaveAccessibleName(/30 sets in total/);

  await page.getByRole("button", { name: "Show kJ" }).click();
  await expect(panel(page, "Energy")).toContainText("7,594 kJ left");
  await page.reload();
  await expect(page.getByRole("button", { name: "Show Cal" })).toBeVisible();
  await expect(panel(page, "Logged so far")).toContainText("544 kJ");
});

test("charts work with arrow keys, the mouse and as a table", async ({ page }) => {
  await startSignedIn(page);
  await open(page);
  const energy = chart(page, "Energy against your target");
  const tip = page.getByTestId("chart-tip");
  await energy.focus();
  await page.keyboard.press("ArrowRight");
  await expect(tip).toContainText("Tuesday 22 Dec");
  await page.keyboard.press("ArrowRight");
  await expect(tip).toContainText("Logged: Nothing logged");
  await expect(energy.locator("[aria-live]")).toHaveText(
    "Wednesday 23 Dec. Logged: Nothing logged. Target: 2,200",
  );
  await page.keyboard.press("End");
  await expect(tip).toContainText("Logged: 385");
  await page.keyboard.press("Escape");
  await expect(tip).toHaveCount(0);

  const donut = chart(page, "Where today’s energy comes from");
  await donut.scrollIntoViewIfNeeded();
  const box = await donut.boundingBox();
  if (!box) throw new Error("The donut has no size");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 16);
  await expect(tip).toContainText(/Carbohydrates.*64%/);
  await page.mouse.move(0, 0);

  const sets = panel(page, "Sets completed");
  await sets.getByText("View as a table").click();
  await expect(sets.getByRole("row")).toHaveCount(8);
  await expect(sets.getByRole("row", { name: "Monday 28 Dec 27" })).toBeVisible();
  await page.getByRole("button", { name: "14 days" }).click();
  await expect(sets.getByRole("row")).toHaveCount(15);
  await expect(sets.getByRole("columnheader").first()).toHaveText("Day in December");
});

test("charts show loading, empty and error states, and Try again loads them", async ({ page }) => {
  await startSignedIn(page);
  await open(page);
  await chartData(page, /Still loading/);
  await expect(page.getByText("Loading Workout activity")).toBeAttached();
  await chartData(page, /No data yet/);
  await expect(page.getByText("Log an exercise from Train and it will show here.")).toBeVisible();
  await chartData(page, /Request fails/);
  await expect(page.getByRole("heading", { name: "This chart didn’t load" })).toHaveCount(4);
  await page.getByRole("button", { name: "Try again" }).first().click();
  await expect(chart(page, "Workout activity")).toBeVisible();
  await expect(page.getByRole("heading", { name: "This chart didn’t load" })).toHaveCount(0);
});

test("a new account sees helpful empty states and can start a program", async ({ page }) => {
  await startSignedIn(page, "employee", "luca");
  await startWith(page, (data) => {
    const luca = personIn(data, "luca");
    luca.status = "Active";
    luca.sessionVersion = 1;
  });
  await open(page);
  await expect(title(page)).toHaveAccessibleName(/, Luca$/);
  for (const text of [
    "Set a target to see what’s left.",
    "Pick one that fits around your roster.",
    "Nothing yet. Your first meal of the day will show here.",
    "You haven’t joined yet.",
    "Log a meal and it will show here.",
    "Your first meal of this wellness day will show here.",
    "Your total builds as you log sets.",
    "Join a challenge to track it here.",
    "Log a workout to earn your first.",
  ])
    await expect(page.getByText(text)).toBeVisible();
  await page.getByRole("button", { name: "Start program: Strong before shift" }).click();
  await expect(page.getByText("Program started")).toBeVisible();
  await expect(page.locator("section").getByRole("heading", { name: "Strong before shift" })).toBeFocused();
  await expect(page.getByRole("link", { name: "Open workout" })).toBeVisible();
});

test("crossing day start resets the day, and widgets can be off", async ({ page }) => {
  await startSignedIn(page);
  await startWith(page, (data) => {
    const profile = data.profiles["profile-a"];
    if (profile) profile.widgets = { challenge: false, badges: false, recommend: false };
  });
  await open(page);
  await expect(page.getByRole("heading", { name: "Challenge completion" })).toBeVisible();
  for (const name of ["December movement", "Latest badge"])
    await expect(page.getByRole("heading", { name, exact: true })).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Suggested programs" })).toHaveCount(0);
  await moveClock(page, 3);
  await expect(page.getByText("Nothing yet. Your first meal of the day will show here.")).toBeVisible();
  await expect(panel(page, "Energy")).toContainText("2,200 Cal left");
});

test("the Challenges page ranks people as the document says", async ({ page }) => {
  await startSignedIn(page);
  await open(page, "/challenges");
  await expect(page.getByRole("list", { name: "December movement ranking" }).getByRole("listitem")).toHaveText([
    /1Kelpie128/,
    /2Tidewater104/,
    /3Night Heron \(you\)94/,
    /4Red Dust88/,
    /5Wattle76/,
    /6Wandoo62/,
    /7Pelican50/,
    /8Bluegum2224/,
  ]);
  await expect(page.getByRole("list", { name: "Team tally ranking" }).getByRole("listitem")).toHaveText([
    /Warehouse620/,
    /Linehaul565/,
    /Maintenance390/,
  ]);
  await expect(page.getByRole("list", { name: "Company cup ranking" }).getByRole("listitem")).toHaveCount(4);

  await page.getByRole("switch", { name: "Show me on leaderboards" }).click();
  await expect(page.getByText("Night Heron (you)")).toHaveCount(0);
  await page.getByRole("button", { name: "Join challenge: Team tally" }).click();
  await expect(page.getByText("You’ve joined the challenge")).toBeVisible();
  await expect(page.getByRole("list", { name: "Team tally ranking" })).toContainText("714");
  await page.getByRole("button", { name: "Leave December movement" }).click();
  await expect(page.getByText("You’ve left the challenge")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Join challenge: December movement" })).toBeVisible();
});

test("finishing a goal earns a badge once, with a celebration and a notification", async ({ page }) => {
  await startSignedIn(page);
  await open(page, "/challenges");
  const badges = panel(page, "Badges");
  await expect(badges).toContainText("Complete a personal challenge");
  await page.getByRole("button", { name: "Join challenge: Five days of logging" }).click();
  await expect(page.getByRole("status").getByText("Badge earned: Challenge finisher")).toBeAttached();
  await expect(page.getByText("Badge earned", { exact: true })).toBeVisible();
  await expect(page.getByText("Badge earned", { exact: true })).toHaveCount(0);
  await expect(badges.getByText("Earned Tuesday 29 Dec")).toHaveCount(3);
  await expect(page.getByRole("link", { name: "Notifications, 1 unread" })).toBeVisible();

  await page.getByRole("button", { name: "Leave Five days of logging" }).click();
  await page.getByRole("button", { name: "Join challenge: Five days of logging" }).click();
  await expect(page.getByText("You’ve joined the challenge")).toBeVisible();
  await expect(page.getByRole("link", { name: "Notifications, 1 unread" })).toBeVisible();
});

test("with reduced motion a badge is a normal message", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await startSignedIn(page);
  await open(page, "/challenges");
  await page.getByRole("button", { name: "Join challenge: Five days of logging" }).click();
  await expect(page.getByText("Badge earned: Challenge finisher")).toBeVisible();
  await expect(page.getByText("Badge earned", { exact: true })).toHaveCount(0);
});

test("an ended challenge can’t be joined or left", async ({ page }) => {
  await startSignedIn(page);
  await startWith(page, (data) => {
    for (const challenge of data.challenges) challenge.endDay = "2026-12-20";
  });
  await open(page, "/challenges");
  await expect(page.getByText("Ended", { exact: true })).toHaveCount(4);
  await expect(page.getByRole("button", { name: /^(Join|Leave)/ })).toHaveCount(0);
  await page.getByRole("link", { name: "Today" }).click();
  await expect(page.getByText("No challenges are running.")).toBeVisible();
});

const pages = ["/today", "/challenges"];

for (const width of [360, 390, 768, 1024])
  test(`Today and Challenges never scroll sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await startSignedIn(page);
    for (const path of pages) {
      await open(page, path);
      await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(extra, path).toBeLessThanOrEqual(0);
    }
  });

for (const colorScheme of ["light", "dark"] as const)
  for (const width of [1360, 390])
    test(`Today and Challenges pass accessibility checks in ${colorScheme} at ${width}px`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 900 });
      await startSignedIn(page);
      for (const path of pages) {
        await open(page, path);
        await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
        for (const summary of await page.getByText("View as a table").all()) await summary.click();
        // The panels fade in even with reduced motion.
        await page.waitForTimeout(1200);
        const { violations } = await new AxeBuilder({ page }).analyze();
        const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`);
        expect.soft(found, path).toEqual([]);
      }
    });
