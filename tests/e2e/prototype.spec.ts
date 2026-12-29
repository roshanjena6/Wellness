import { expect, test, type Page } from "@playwright/test";
import { changeRole, main, open, personIn, saved, signIn, startSignedIn, startWith, title } from "./helpers";

// The checks in reference/prototype-tests.py that the other files don't already make.

const setRole = async (page: Page, role: Parameters<typeof changeRole>[1], path: string) => {
  await saved(page);
  await changeRole(page, role);
  await open(page, path);
};
const demo = async (page: Page) => {
  const button = page.getByRole("button", { name: "Demo controls" });
  if ((await button.getAttribute("aria-expanded")) === "false") await button.click();
};
const switchTo = async (page: Page, name: RegExp) => {
  await demo(page);
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("option", { name }).click();
  await page.keyboard.press("Escape");
};

test("people see only their own roles, and a role they don’t have is refused", async ({ page }) => {
  await startSignedIn(page, "employee", "jordan");
  await open(page);
  await page.getByRole("button", { name: /^Role/ }).click();
  await expect(page.getByRole("listbox").getByRole("option")).toHaveText([/Employee/]);
  await page.keyboard.press("Escape");
  await changeRole(page, "super");
  await page.goto("/platform/companies");
  await expect(page).toHaveURL("/today");
  await expect(page.getByRole("link", { name: "Companies" })).toHaveCount(0);
});

test("someone with two roles can switch, and starts with their own empty data", async ({ page }) => {
  await startSignedIn(page, "company", "amara");
  await open(page, "/company/people");
  await page.getByRole("button", { name: /^Role/ }).click();
  await expect(page.getByRole("listbox").getByRole("option")).toHaveCount(2);
  await page.getByRole("option", { name: /Employee/ }).click();
  await expect(title(page)).toHaveAccessibleName(/Amara/);
  await expect(page.getByText("Nothing yet. Your first meal of the day will show here.")).toBeVisible();
});

test("a reminder comes before the shift, and quiet hours hold news until they end", async ({ page }) => {
  await startWith(page, (data) => {
    const profile = data.profiles["profile-a"];
    if (profile) profile.quietHours = { from: "16:00", until: "18:00" };
  });
  // 17:20 in Brisbane is 16 hours after the demo clock starts, and 100 minutes before the shift.
  await startSignedIn(page, "company");
  await open(page, "/company/announcements");
  await demo(page);
  for (let index = 0; index < 2; index++) await page.getByRole("dialog").getByRole("button", { name: "+6 hours" }).click();
  for (let index = 0; index < 4; index++) await page.getByRole("button", { name: "+1 hour" }).click();
  await page.keyboard.press("Escape");
  await page.getByLabel("Title").fill("Held one");
  await page.getByLabel("Message", { exact: true }).fill("Wait for it");
  await page.getByRole("button", { name: "Send announcement" }).click();
  await expect(page.getByText(/^Sent to/)).toBeVisible();
  await setRole(page, "employee", "/notifications");
  await expect(page.getByText(/^2 held until your quiet hours end\.$/)).toBeVisible();
  await expect(main(page)).not.toContainText("Held one");
  await demo(page);
  await page.getByRole("button", { name: "+1 hour" }).click();
  await page.keyboard.press("Escape");
  await expect(main(page)).toContainText("Held one");
  await expect(main(page)).toContainText("Time for a session before your shift?");
});

test("the demo can use the real time", async ({ page }) => {
  await startSignedIn(page);
  await open(page);
  await demo(page);
  await page.getByRole("switch", { name: "Use the real time" }).click();
  await expect(page.getByRole("button", { name: "+1 hour" })).toHaveCount(0);
  const now = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Brisbane", weekday: "short", day: "numeric" });
  const parts = Object.fromEntries(now.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  await expect(page.locator("header")).toContainText(`${parts["weekday"] ?? ""} ${parts["day"] ?? ""}`);
});

test("an error sits top right in red, doesn’t stack, and success clears it", async ({ page }) => {
  await startSignedIn(page);
  await open(page, "/train/history");
  await page.getByRole("button", { name: /^Edit Goblet squat/ }).first().click();
  for (const name of ["Sets", "Reps", "Weight (kg)"]) await page.getByLabel(name).fill("");
  const save = page.getByRole("button", { name: "Save changes" });
  await save.click();
  const error = page.getByRole("alert");
  await expect(error).toContainText("Enter sets and reps, minutes or distance");
  await expect(error).toHaveCSS("background-color", "rgb(185, 63, 63)");
  await expect
    .poll(async () => {
      const box = await error.boundingBox();
      return box ? [Math.round(box.y), Math.round(1360 - box.x - box.width), Math.round(box.width)] : null;
    })
    .toEqual([18, 18, 390]);
  await save.click();
  await page.waitForTimeout(300);
  await expect(error).toHaveCount(1);
  await error.getByRole("button").click();
  await expect(error).toHaveCount(0);
  await save.click();
  await expect(error).toHaveCount(1);
  await page.getByLabel("Sets").fill("3");
  await page.getByLabel("Reps").fill("8");
  await save.click();
  await expect(page.getByText("Changes saved")).toBeVisible();
  await expect(error).toHaveCount(0);
});

test("long histories keep a short pager, and changing page clears an error", async ({ page }) => {
  await startWith(page, (data) => {
    const profile = data.profiles["profile-a"];
    const [entry] = profile?.workoutLog ?? [];
    if (profile && entry)
      profile.workoutLog = Array.from({ length: 257 }, (_, index) => ({ ...entry, id: `w${index}`, minutes: 1 + (index % 9) }));
  });
  await startSignedIn(page);
  await open(page, "/train/history");
  expect(await page.getByRole("button", { name: /^Page \d+/ }).count()).toBeLessThanOrEqual(5);
  await page.getByRole("button", { name: "Page 26" }).click();
  await expect(page.getByText("Showing 251 to 257 of 257 entries")).toBeVisible();
  await page.getByRole("button", { name: "Previous" }).click();
  await expect(page.getByText("Showing 241 to 250 of 257 entries")).toBeVisible();
  await page.getByRole("button", { name: /^Edit / }).first().click();
  for (const name of ["Sets", "Reps", "Minutes"]) await page.getByLabel(name, { exact: true }).fill("");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("alert")).toHaveCount(1);
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.evaluate(() => {
    window.scrollTo(0, 300);
  });
  await page.getByRole("link", { name: "Eat" }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("the program panel scrolls away with the page", async ({ page }) => {
  await page.setViewportSize({ width: 1360, height: 600 });
  await startSignedIn(page);
  await open(page, "/train/program");
  await page.getByRole("button", { name: "Open Goblet squat" }).click();
  const panel = main(page).locator("section").first();
  await page.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight);
  });
  const { top, position } = await panel.evaluate((item) => ({
    top: item.getBoundingClientRect().top,
    position: getComputedStyle(item).position,
  }));
  expect(top).toBeLessThan(0);
  expect(position).not.toBe("sticky");
});

test("a comment tells the author, and only display names show", async ({ page }) => {
  await startWith(page, (data) => {
    for (const id of ["profile-a", "profile-b"]) {
      const profile = data.profiles[id];
      if (profile) profile.inCommunity = true;
    }
    const heron = data.profiles["profile-a"];
    if (heron) heron.quietHours = { from: "00:00", until: "00:00" };
  });
  await startSignedIn(page, "employee", "jordan");
  await open(page, "/community");
  await page.getByLabel("Write a post").fill("Night shift crew, say hi");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByRole("list", { name: "Posts", exact: true })).toContainText("Night shift crew");
  await switchTo(page, /Tess Nguyen/);
  await page.getByRole("link", { name: "Community" }).click();
  await page.getByRole("button", { name: "Support 0, post by Night Heron" }).click();
  await page.getByRole("button", { name: "Comments 0, post by Night Heron" }).click();
  await page.getByLabel("Add a comment").fill("Hi from Perth");
  await page.getByRole("button", { name: "Post comment" }).click();
  await expect(main(page)).toContainText("Hi from Perth");
  expect(await main(page).innerHTML()).not.toMatch(/Harbourline|Red Gum|Jordan|profile-/);
  await switchTo(page, /Jordan Pike/);
  await page.getByRole("link", { name: /^Notifications/ }).click();
  await expect(main(page)).toContainText("commented on your post");
  await expect(main(page)).toContainText("supported your post");

  // Their comment can be reported, and suspending its author blocks them.
  await page.getByRole("link", { name: "Community" }).click();
  await page.getByRole("button", { name: "Comments 1, post by Night Heron" }).click();
  await page.getByRole("button", { name: /^Report comment/ }).click();
  await switchTo(page, /Lin Zhao/);
  await page.getByRole("link", { name: "Moderation" }).click();
  await expect(main(page)).toContainText("Hi from Perth");
  await page.getByRole("button", { name: /^Remove and suspend author: comment/ }).click();
  await switchTo(page, /Tess Nguyen/);
  await page.getByRole("link", { name: "Community" }).click();
  await expect(main(page)).toContainText("suspended your access");
});

test("a new food badge is earned from what is already logged", async ({ page }) => {
  await startSignedIn(page, "super");
  await open(page, "/platform/challenges");
  await page.getByRole("button", { name: "New badge" }).click();
  await page.getByLabel("Name", { exact: true }).fill("First meal");
  await page.getByLabel("Earned for").selectOption("food");
  await page.getByLabel("How many").fill("1");
  await page.getByRole("button", { name: "Add badge" }).click();
  await expect(page.getByText("Badge added")).toBeVisible();
  await setRole(page, "employee", "/challenges");
  await expect(main(page).getByRole("listitem").filter({ hasText: "First meal" })).toContainText("Earned");
});

test("notes say what is real, close with Escape, and give focus back", async ({ page }) => {
  await startSignedIn(page, "company");
  await open(page, "/company/reports");
  const note = page.getByRole("button", { name: /^Prototype note/ }).first();
  await note.click();
  await expect(page.getByRole("dialog")).toContainText("Works here:");
  await expect(page.getByRole("dialog")).toContainText("At launch:");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(note).toBeFocused();
  await open(page, "/demo/whats-real");
  expect(await page.locator("tbody tr").count()).toBeGreaterThanOrEqual(12);
});

test("after a reset the history starts again from the sample", async ({ page }) => {
  await startSignedIn(page);
  await open(page, "/train/history");
  await page.getByRole("button", { name: /^Delete / }).first().click();
  await expect(page.getByText("Showing 1 to 10 of 19 entries")).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await demo(page);
  await page.getByRole("button", { name: "Reset demo" }).click();
  await page.getByRole("button", { name: "Yes, reset" }).click();
  await expect(page.getByText("Showing 1 to 10 of 20 entries")).toBeVisible();
});

test("a bad brand colour is refused and nothing changes", async ({ page }) => {
  await startSignedIn(page, "company");
  await open(page, "/company/branding");
  const before = (await saved(page)).companies ?? null;
  await page.getByLabel("Main colour", { exact: true }).fill("#12");
  await page.getByRole("button", { name: "Save branding" }).click();
  await expect(page.getByRole("alert")).toContainText("Enter a valid HEX colour");
  expect((await saved(page)).companies ?? null).toEqual(before);
});

test("an exercise with 1,000 entries and 500 people stay quick", async ({ page }) => {
  await startWith(page, (data) => {
    const profile = data.profiles["profile-a"];
    const [workout] = profile?.workoutLog ?? [];
    const [food] = profile?.foodLog ?? [];
    if (profile && workout && food) {
      profile.workoutLog = Array.from({ length: 1000 }, (_, index) => ({ ...workout, id: `w${index}` }));
      profile.foodLog = Array.from({ length: 1000 }, (_, index) => ({ ...food, id: `f${index}` }));
    }
    const jordan = personIn(data, "jordan");
    for (let index = 0; index < 500; index++)
      data.people.push({ ...jordan, id: `n${index}`, email: `n${index}@redgum.example`, profileId: null });
  });
  await startSignedIn(page);
  await open(page, "/train/history");
  const quick = async (act: () => Promise<void>) => {
    const from = Date.now();
    await act();
    expect(Date.now() - from).toBeLessThan(2000);
  };
  await quick(async () => {
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByText("Showing 11 to 20 of 1,000 entries").or(page.getByText("Showing 11 to 20 of 1000 entries"))).toBeVisible();
  });
  await quick(async () => {
    await page.getByRole("link", { name: "Today" }).click();
    await expect(page.getByRole("heading", { name: "Logged so far" })).toBeVisible();
  });
});

test("signing in, choosing a role and logging food work with the keyboard alone", async ({ page }) => {
  await open(page, "/login");
  await page.getByLabel("Work email").focus();
  await page.keyboard.type("reviewer@workwell.example");
  await page.keyboard.press("Tab");
  await page.keyboard.type("Shift2026!");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/today");
  // Each page moves focus to its title once it is ready.
  await expect(page.getByRole("heading", { level: 1, name: /Jordan/ })).toBeFocused();
  await page.getByRole("button", { name: /^Role/ }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.type("coach");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/coach/programs");
  await expect(page.getByRole("heading", { level: 1, name: "Programs" })).toBeFocused();
  await page.getByRole("button", { name: /^Role/ }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/today");
  await expect(page.getByRole("heading", { level: 1, name: /Jordan/ })).toBeFocused();
  await page.getByRole("link", { name: "Eat" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/eat/log");
  await page.getByLabel("Search foods").focus();
  await page.keyboard.type("muesli bar");
  await page.getByRole("button", { name: "Add Muesli bar" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Serves", { exact: true })).toBeVisible();
  await page.getByLabel("Serves", { exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Muesli bar logged")).toBeVisible();
});

test("a menu opened while the page is still changing keeps the keyboard", async ({ page }) => {
  // Opens the menu at the moment the address changes, before the new page is drawn.
  await page.addInitScript(() => {
    let opened = false;
    for (const change of ["pushState", "replaceState"] as const) {
      const original = history[change].bind(history);
      history[change] = (...values: Parameters<History["pushState"]>) => {
        original(...values);
        if (opened || location.pathname !== "/coach/programs") return;
        opened = true;
        document.querySelector<HTMLElement>('[aria-label^="Role"]')?.click();
      };
    }
  });
  await startSignedIn(page);
  await open(page, "/today");
  await page.getByRole("button", { name: /^Role/ }).click();
  await page.getByRole("option", { name: /^Coach/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Programs" })).toBeVisible();
  await expect(page.getByRole("listbox")).toBeFocused();
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/today");
});

for (const colorScheme of ["light", "dark"] as const)
  test(`the colour tokens have enough contrast in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await open(page, "/login");
    const low = await page.evaluate(() => {
      const paint = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      const styles = getComputedStyle(document.documentElement);
      const light = (token: string) => {
        if (!paint) throw new Error("No canvas");
        paint.fillStyle = styles.getPropertyValue(token).trim();
        paint.fillRect(0, 0, 1, 1);
        const [red = 0, green = 0, blue = 0] = [...paint.getImageData(0, 0, 1, 1).data].map((value) => {
          const part = value / 255;
          return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      };
      const text = [
        ["text", "bg"],
        ["text", "surface-alt"],
        ["text-muted", "bg"],
        ["text-muted", "surface-alt"],
        ["on-panel", "panel"],
        ["on-panel-muted", "panel"],
        ["on-accent", "accent"],
        ["success-text", "success-bg"],
        ["warning-text", "warning-bg"],
        ["error-text", "error-bg"],
        ["error-text", "surface"],
        ["warning-text", "surface"],
      ].map(([front, back]) => [`--color-${front ?? ""}`, `--color-${back ?? ""}`, 4.5] as const);
      const graphics = [
        ["--color-border-strong", "--color-surface", 3],
        ["--chart-1", "--color-surface", 3],
        ["--chart-2", "--color-surface", 3],
        ["--chart-edge", "--color-surface", 3],
        ["--color-focus", "--color-bg", 3],
      ] as const;
      return [...text, ...graphics].flatMap(([front, back, needed]) => {
        const [one, two] = [light(front), light(back)];
        const ratio = (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05);
        return ratio < needed ? [`${front} on ${back}: ${ratio.toFixed(2)}`] : [];
      });
    });
    expect(low).toEqual([]);
  });

test("the sign-in form can also be used after an error, without retyping", async ({ page }) => {
  await open(page, "/login");
  await signIn(page, "jordan.pike@redgum.example", "wrong");
  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill("Shift2026!");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/today");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("going over the target says by how much", async ({ page }) => {
  await startWith(page, (data) => {
    const profile = data.profiles["profile-a"];
    if (profile?.target) profile.target.calories = 1200;
    for (const entry of profile?.foodLog.slice(-3) ?? []) entry.servings = 5;
  });
  await startSignedIn(page);
  await open(page);
  await expect(main(page)).toContainText("725 Cal over your estimate.");
});

test("people delete only their own comments", async ({ page }) => {
  await startWith(page, (data) => {
    const profile = data.profiles["profile-a"];
    if (profile) profile.inCommunity = true;
  });
  await startSignedIn(page);
  await open(page, "/community");
  await page.getByRole("button", { name: /^Comments 1, post by Kelpie/ }).click();
  await expect(page.getByRole("button", { name: /^Delete your comment/ })).toHaveCount(0);
  await page.getByLabel("Add a comment").fill("Mine have egg");
  await page.getByRole("button", { name: "Post comment" }).click();
  await page.getByRole("button", { name: "Delete your comment: Mine have egg" }).click();
  await expect(page.getByRole("list", { name: "Comments" }).getByRole("listitem")).toHaveCount(1);
  await expect(page.getByRole("list", { name: "Comments" })).toContainText("What do you put in yours?");
});
