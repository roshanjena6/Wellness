import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { open, PASSWORD, personIn, signIn, startSignedIn, startWith, title } from "./helpers";

const JORDAN = "jordan.pike@redgum.example";
const NEW = "nightowl2026";
const alert = (page: Page) => page.getByRole("alert");
const expectError = async (page: Page, heading: string, message: string | RegExp) => {
  // An older message may still be fading out.
  await expect(alert(page)).toHaveCount(1);
  await expect(alert(page).getByText(heading, { exact: true })).toBeVisible();
  await expect(alert(page).getByText(message)).toBeVisible();
};
/** A message with no timer has no bar showing the time left. */
const timerBar = (page: Page) => alert(page).locator("i");
const readCode = async (page: Page) =>
  /\d{6}/.exec((await page.getByText(/^Your code is/).first().textContent()) ?? "")?.[0] ?? "";

test.describe("the sign-in table", () => {
  test("wrong email or password", async ({ page }) => {
    await open(page, "/login");
    await signIn(page, JORDAN, "wrong-password");
    await expectError(page, "Sign-in failed", "That email and password don’t match. Check them and try again.");
    const password = page.getByLabel("Password", { exact: true });
    await expect(password).toBeFocused();
    await expect(password).toHaveAttribute("aria-invalid", "true");
    await expect(password).toHaveValue("wrong-password");
    await expect(page.getByLabel("Work email")).toHaveValue(JORDAN);
    await expect(timerBar(page)).toHaveCount(1);
    await password.press("End");
    await password.pressSequentially("x");
    await expect(password).not.toHaveAttribute("aria-invalid");
    await signIn(page, "nobody@redgum.example");
    await expect(alert(page).getByText("Sign-in failed")).toBeVisible();
  });

  test("the fifth wrong try locks sign-in for 60 seconds", async ({ page }) => {
    const attempts = () => page.evaluate(() => localStorage.getItem("workwell:sign-in-attempts") ?? "");
    /** Moves the end of the lock closer. Jumping the page's clock would stall the messages' animation. */
    const letPass = (seconds: number) =>
      page.evaluate((ms) => {
        const saved = JSON.parse(localStorage.getItem("workwell:sign-in-attempts") ?? "{}") as Record<
          string,
          { failed: number; lockedUntil: number }
        >;
        for (const entry of Object.values(saved)) entry.lockedUntil -= ms;
        localStorage.setItem("workwell:sign-in-attempts", JSON.stringify(saved));
      }, seconds * 1000);
    await open(page, "/login");
    for (let tries = 1; tries <= 4; tries++) {
      await signIn(page, JORDAN, `wrong-${tries}`);
      await expect.poll(attempts).toContain(`:${tries},`);
    }
    await signIn(page, JORDAN, "wrong-5");
    await expectError(page, "Sign-in is locked", "Too many tries. Wait 60 seconds, then try again.");
    await letPass(20);
    await signIn(page, JORDAN);
    await expectError(page, "Sign-in is locked", /Wait (3\d|40) seconds/);
    await letPass(40);
    await signIn(page, JORDAN);
    await expect(page).toHaveURL("/today");
  });

  test("not accepted yet", async ({ page }) => {
    await open(page, "/login");
    await signIn(page, "luca.ferraro@redgum.example");
    await expectError(page, "You can’t sign in yet", "Accept your invitation first. It’s in the demo inbox.");
  });

  test("deactivated", async ({ page }) => {
    await startWith(page, (data) => {
      personIn(data, "jordan").status = "Deactivated";
    });
    await open(page, "/login");
    await expect(page.getByRole("button", { name: /Jordan Pike/ })).toHaveCount(0);
    await signIn(page, JORDAN);
    await expectError(page, "You can’t sign in", "Your account has been deactivated. Contact your company admin.");
    await expect(timerBar(page)).toHaveCount(0);
  });

  test("company suspended", async ({ page }) => {
    await startWith(page, (data) => {
      for (const company of data.companies) if (company.id === "a") company.status = "suspended";
    });
    await open(page, "/login");
    await signIn(page, JORDAN);
    await expectError(page, "You can’t sign in", "Your company’s access is paused. Contact your company admin.");
    await expect(timerBar(page)).toHaveCount(0);
  });

  test("wrong code, then the right one", async ({ page }) => {
    await startWith(page, (data) => {
      personIn(data, "jordan").mfaEnabled = true;
    });
    await open(page, "/login");
    await signIn(page, JORDAN);
    await expect(page).toHaveURL("/verify");
    await expect(page.getByText(`We sent a 6-digit code to ${JORDAN}.`)).toBeVisible();
    await page.getByRole("button", { name: "Open demo inbox" }).last().click();
    const code = await readCode(page);
    await page.getByLabel("Code").fill(code === "111111" ? "222222" : "111111");
    await page.getByLabel("Code").press("Enter");
    await expectError(page, "Code not accepted", "That code isn’t right. Check the demo inbox and try again.");
    await expect(page.getByLabel("Code")).toBeFocused();
    await page.getByLabel("Code").fill(code);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL("/today");
    await expect(alert(page)).toHaveCount(0);
  });

  test("old code", async ({ page }) => {
    await page.clock.install();
    await startWith(page, (data) => {
      personIn(data, "jordan").mfaEnabled = true;
    });
    await open(page, "/login");
    await signIn(page, JORDAN);
    await expect(page).toHaveURL("/verify");
    await page.getByRole("button", { name: "Open demo inbox" }).last().click();
    await page.getByLabel("Code").fill(await readCode(page));
    await page.clock.fastForward("10:01");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL("/login");
    await expectError(page, "Code not accepted", "That code has expired. Sign in again for a new one.");
  });
});

test("a reset link works once and the old password stops working", async ({ page }) => {
  await open(page, "/login");
  await page.getByRole("link", { name: "Forgot password" }).click();
  await expect(page).toHaveURL("/forgot-password");
  await page.getByLabel("Work email").fill(JORDAN);
  await page.getByLabel("Work email").press("Enter");
  await expect(page.getByText("If that email has an account, a reset link is in the demo inbox.")).toBeVisible();
  await page.getByRole("link", { name: "Reset password" }).click();
  await expect(page).toHaveURL(/\/set-password\//);
  const link = page.url();
  await page.getByLabel("New password").fill("short");
  await page.getByRole("button", { name: "Save password" }).click();
  await expectError(page, "Password not saved", "Use at least 10 characters, with a letter and a number");
  await page.getByLabel("New password").fill(NEW);
  await page.getByLabel("Type it again").fill(NEW);
  await page.getByLabel("Type it again").press("Enter");
  await expect(page).toHaveURL("/today");
  await expect(page.getByText("Password saved. You’re signed in.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Notifications, 1 unread" })).toBeVisible();

  await page.goto(link);
  await expect(page.getByRole("heading", { name: "This link doesn’t work any more" })).toBeVisible();
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page.getByText("You’re signed out.")).toBeVisible();
  await signIn(page, JORDAN);
  await expect(alert(page).getByText("Sign-in failed")).toBeVisible();
  await signIn(page, JORDAN, NEW);
  await expect(page).toHaveURL("/today");
});

test("an invited person chooses a password and becomes active", async ({ page }) => {
  await startWith(page, (data) => {
    data.demoInbox = [
      {
        id: "invite",
        to: "luca.ferraro@redgum.example",
        subject: "You’re invited to WorkWell",
        body: "Hi Luca",
        sentAt: "2026-12-28T15:20:00.000Z",
        action: { kind: "set-password", personId: "luca", label: "Accept invitation", used: false },
      },
    ];
  });
  await open(page, "/demo/inbox");
  await page.getByRole("link", { name: "Accept invitation" }).click();
  await expect(page.getByRole("heading", { name: "Welcome, Luca" })).toBeVisible();
  await page.getByLabel("New password").fill(NEW);
  await page.getByLabel("Type it again").fill(NEW);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(title(page)).toHaveAccessibleName("Quiet hours, Luca");
  await page.goto("/demo/inbox");
  await expect(page.getByText("Used", { exact: true })).toBeVisible();
});

test("people go back to the page they wanted, and a refresh keeps them signed in", async ({ page }) => {
  await open(page, "/company/reports");
  await expect(page).toHaveURL("/login");
  await page.getByRole("button", { name: /Amara Osei/ }).click();
  await expect(page).toHaveURL("/company/reports");
  await page.reload();
  await expect(title(page)).toHaveAccessibleName("Reports");
  await page.goto("/platform/overview");
  await expect(page).toHaveURL("/company/people");
  await page.goto("/login");
  await expect(page).toHaveURL("/company/people");
});

test("30 idle minutes sign the person out, with the reason", async ({ page }) => {
  await page.clock.install();
  await open(page, "/login");
  await page.getByRole("button", { name: /Jordan Pike/ }).click();
  await page.getByRole("link", { name: "Challenges" }).click();
  await expect(page).toHaveURL("/challenges");
  await page.clock.fastForward("31:00");
  await expect(page).toHaveURL("/login");
  await expect(page.getByText("You were signed out after 30 minutes without activity.")).toBeVisible();
  await page.getByRole("button", { name: /Jordan Pike/ }).click();
  await expect(page).toHaveURL("/challenges");
});

test("changing the password signs out other devices but not this browser's tabs", async ({ context }) => {
  const page = await context.newPage();
  await open(page, "/login");
  await page.getByRole("button", { name: /Jordan Pike/ }).click();
  const other = await context.newPage();
  await open(other, "/account");
  await page.goto("/account");
  await page.getByLabel("Current password").fill(PASSWORD);
  await page.getByLabel("New password").fill(NEW);
  await page.getByLabel("Type it again").fill(NEW);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed. Other devices are signed out.")).toBeVisible();
  await expect(page.getByLabel("Current password")).toHaveValue("");
  await expect(other.getByRole("link", { name: "Notifications, 1 unread" })).toBeVisible();
  await expect(other).toHaveURL("/account");
  await page.getByRole("button", { name: "Sign out on every device" }).click();
  await expect(page.getByText("You’re signed out on every device.")).toBeVisible();
  await expect(other).toHaveURL("/login");
});

test("a paused company shows why, but the account still opens", async ({ page }) => {
  await startWith(page, (data) => {
    for (const company of data.companies) if (company.id === "a") company.status = "suspended";
  });
  await startSignedIn(page);
  await open(page, "/today");
  await expect(title(page)).toHaveAccessibleName("Access is paused");
  await open(page, "/account");
  await expect(title(page)).toHaveAccessibleName("Your account");
});

test("notifications open their page and can all be read", async ({ page }) => {
  await startWith(page, (data) => {
    const item = { category: "news", body: "Hello", createdAt: "2026-12-28T10:00:00.000Z", read: false } as const;
    data.notifications["profile-a"] = [
      { ...item, id: "1", title: "New challenge", linkTo: "/challenges", deliverAt: null },
      { ...item, id: "2", title: "Roster news", linkTo: null, deliverAt: null },
      { ...item, id: "3", title: "Later", linkTo: null, deliverAt: "2026-12-29T05:30:00.000Z" },
    ];
  });
  await startSignedIn(page);
  await open(page, "/notifications");
  await expect(page.getByText("1 held until your quiet hours end.")).toBeVisible();
  await expect(page.getByText("Later")).toHaveCount(0);
  await page.getByRole("button", { name: "Open New challenge" }).click();
  await expect(page).toHaveURL("/challenges");
  await page.getByRole("link", { name: "Notifications, 1 unread" }).click();
  await page.getByRole("button", { name: "Mark all as read" }).click();
  await expect(page.getByRole("link", { name: "Notifications, 0 unread" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Mark all as read" })).toHaveCount(0);
});

test("data can be exported, then cleared after asking", async ({ page }) => {
  await startSignedIn(page, "employee", "jordan");
  await open(page, "/account");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export my data" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("workwell-my-data.json");
  const saved = JSON.parse(readFileSync(await file.path(), "utf8")) as { profile: { foodLog: unknown[] } };
  expect(saved.profile.foodLog.length).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Clear my data" }).click();
  await page.getByRole("button", { name: "Keep it" }).click();
  await page.getByRole("button", { name: "Clear my data" }).click();
  await expect(page.getByText("Clear all your logs and targets?")).toBeVisible();
  await page.getByRole("button", { name: "Clear my data" }).click();
  await expect(page.getByText("Your logs and targets are cleared")).toBeVisible();
});

test("the demo panel switches account and resets after asking", async ({ page }) => {
  await startSignedIn(page);
  await open(page);
  const demo = page.getByRole("button", { name: "Demo controls" });
  await demo.click();
  await page.getByRole("button", { name: /^Chart data/ }).click();
  await page.getByRole("option", { name: /Request fails/ }).click();
  await expect(page.getByRole("button", { name: "Chart data: Request fails" })).toBeVisible();
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("option", { name: /Priya Shah/ }).click();
  await expect(page).toHaveURL("/company/people");
  if ((await demo.getAttribute("aria-expanded")) === "false") await demo.click();
  await page.getByRole("button", { name: "+1 hour" }).click();
  await page.getByRole("button", { name: "Reset demo" }).click();
  await page.getByRole("button", { name: "Keep my changes" }).click();
  await expect(page.getByText("Tuesday 29 Dec, 2:20 am")).toBeVisible();
  await page.getByRole("button", { name: "Reset demo" }).click();
  await page.getByRole("button", { name: "Yes, reset" }).click();
  await expect(page.getByText("Demo reset", { exact: true })).toBeVisible();
  await expect(page.getByText("Tuesday 29 Dec, 1:20 am")).toBeVisible();
  await expect(page).toHaveURL("/company/people");
});

for (const colorScheme of ["light", "dark"] as const)
  for (const width of [1360, 390])
    test(`account pages pass accessibility checks in ${colorScheme} at ${width}px`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 844 });
      const check = async (name: string) => {
        // The title fades in even with reduced motion.
        await page.waitForTimeout(1200);
        const { violations } = await new AxeBuilder({ page }).analyze();
        const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html.slice(0, 120)).join(" | ")}`);
        expect.soft(found, name).toEqual([]);
      };
      await open(page, "/forgot-password");
      await check("forgot");
      await page.getByLabel("Work email").fill(JORDAN);
      await page.getByRole("button", { name: "Send reset link" }).click();
      await expect(page).toHaveURL("/login");
      await check("sign-in with notice and inbox");
      await page.getByRole("link", { name: "Reset password" }).click();
      await check("set password");
      await page.getByLabel("New password").fill(NEW);
      await page.getByLabel("Type it again").fill(NEW);
      await page.getByRole("button", { name: "Save password" }).click();
      await expect(page).toHaveURL("/today");
      for (const path of ["/account", "/notifications", "/demo/inbox", "/demo/whats-real"]) {
        await open(page, path);
        await check(path);
      }
    });
