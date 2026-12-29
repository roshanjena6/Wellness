import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type { Role } from "../../src/domain/types";
import { main, open, PASSWORD, personIn, signIn, startSignedIn, startWith } from "./helpers";

const rolePages: Record<Role, string[]> = {
  employee: [
    "/today",
    "/train/program",
    "/train/programs",
    "/train/exercises",
    "/train/history",
    "/eat/log",
    "/eat/plans",
    "/eat/recipes",
    "/eat/targets",
    "/challenges",
    "/community",
    "/documents",
    "/you",
    "/notifications",
    "/account",
    "/demo/whats-real",
    "/demo/inbox",
  ],
  company: ["people", "groups", "reports", "challenges", "documents", "announcements", "branding", "activity"].map(
    (name) => `/company/${name}`,
  ),
  coach: ["programs", "exercises", "recipes", "meal-plans"].map((name) => `/coach/${name}`),
  super: ["overview", "companies", "people", "challenges", "moderation", "documents", "announcements", "audit"].map(
    (name) => `/platform/${name}`,
  ),
};
const signedInPages = (Object.keys(rolePages) as Role[]).flatMap((role) => rolePages[role].map((path) => ({ role, path })));

/** Something on every page to press: a post, a group, an announcement and an unread message. */
const fill = (page: Page) =>
  startWith(page, (data) => {
    const profile = data.profiles["profile-a"];
    if (profile) profile.inCommunity = true;
    data.notifications["profile-a"] = [
      { id: "1", category: "news", title: "Hello", body: "Hi", createdAt: "2026-12-28T10:00:00.000Z", read: false, linkTo: null, deliverAt: null },
    ];
    const [challenge] = data.challenges;
    if (challenge) data.challenges.push({ ...challenge, id: "own", scope: "a", title: "Depot steps" });
  });
const start = async (page: Page, role: Role, path: string) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fill(page);
  await startSignedIn(page, role);
  await openAndSettle(page, path);
};
/** Waits for the page's code, its charts and the panels' fade. */
const openAndSettle = async (page: Page, path: string) => {
  await open(page, path);
  await expect(main(page).locator(":scope > * > *").first()).toHaveCSS("opacity", "1");
  await page.waitForTimeout(700);
};

for (const { role, path } of signedInPages)
  test(`${path}: every button does something, and nothing goes wrong`, async ({ page }) => {
    test.setTimeout(120_000);
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    await start(page, role, path);
    // One of each kind is enough: "Delete Banana" stands for every Delete.
    const kinds = await main(page)
      .locator("button:visible:enabled")
      .evaluateAll((buttons) => {
        const seen = new Set<string>();
        return buttons.flatMap((button, index) => {
          // The chosen filter, tab or page number has nothing left to do.
          if (button.getAttribute("aria-pressed") === "true" || button.hasAttribute("aria-current")) return [];
          const kind = (button.textContent.trim() || button.getAttribute("aria-label") || "").replace(/\d+/g, "#");
          if (seen.has(kind)) return [];
          seen.add(kind);
          return [{ index, kind }];
        });
      });
    const dead: string[] = [];
    for (const [turn, { index, kind }] of kinds.entries()) {
      if (turn) {
        // Starts again from the same data, so an earlier press can't have taken this button away.
        await page.evaluate(() => {
          sessionStorage.clear();
        });
        await openAndSettle(page, path);
      }
      const button = main(page).locator("button:visible:enabled").nth(index);
      await page.evaluate(() => {
        const state = window as unknown as { changes: number };
        state.changes = 0;
        const count = () => {
          state.changes++;
        };
        new MutationObserver(count).observe(document.body, {
          subtree: true,
          childList: true,
          characterData: true,
          attributes: true,
          attributeFilter: ["aria-expanded", "aria-pressed", "aria-checked", "aria-selected", "aria-invalid", "value", "d", "disabled"],
        });
        document.addEventListener("input", count, true);
      });
      let left = false;
      const note = () => {
        left = true;
      };
      page.once("download", note);
      page.once("filechooser", note);
      page.once("framenavigated", note);
      await button.click();
      await expect
        .poll(() => left || page.evaluate(() => (window as unknown as { changes?: number }).changes !== 0), { timeout: 1500 })
        .toBe(true)
        .catch(() => dead.push(kind));
      page.off("download", note);
      page.off("filechooser", note);
      page.off("framenavigated", note);
    }
    expect(dead, "buttons that do nothing").toEqual([]);
    expect(problems).toEqual([]);
  });

for (const role of Object.keys(rolePages) as Role[])
  test(`every link inside the app opens a real page: ${role}`, async ({ page }) => {
    test.setTimeout(60_000);
    const known = new Set(signedInPages.map((item) => item.path).concat("/train", "/eat"));
    await start(page, role, "/account");
    for (const path of rolePages[role]) {
      await openAndSettle(page, path);
      const found = await page.locator("a").evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
      const unknown = found.filter((address) => !known.has(address) && !/^(https:\/\/|blob:|data:)/.test(address));
      expect.soft(unknown, path).toEqual([]);
    }
  });

/** Presses Tab until focus comes round again, and gives what was missed or had no visible focus. */
async function tabThrough(page: Page) {
  const total = await page.evaluate(() => {
    const names = "a[href], button, input, select, textarea, summary, [tabindex='0']";
    const items = [...document.querySelectorAll<HTMLElement>(names)].filter(
      (item) => item.tabIndex >= 0 && !item.matches(":disabled") && item.checkVisibility({ visibilityProperty: true }),
    );
    for (const item of items) item.dataset["waiting"] = "";
    window.scrollTo(0, 0);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    // Chrome stops at the day, month, year and calendar of a date, and the parts of a time.
    return items.reduce((sum, item) => sum + (item.matches("[type=date], [type=time]") ? 4 : 1), 0);
  });
  const noRing = new Set<string>();
  for (let press = 0; press < total + 5; press++) {
    await page.keyboard.press("Tab");
    const problem = await page.evaluate(() => {
      const item = document.activeElement;
      if (!(item instanceof HTMLElement) || item === document.body) return null;
      delete item.dataset["waiting"];
      // The calendar or clock icon inside a field has the browser's own ring.
      if (!item.matches(":focus")) return null;
      const rings = [item, item.parentElement, item.closest("label"), item.nextElementSibling].filter((one) => one !== null);
      const shows = rings.some((one) => {
        const style = getComputedStyle(one);
        return (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2) || style.boxShadow !== "none";
      });
      return shows ? null : item.outerHTML.slice(0, 140);
    });
    if (problem) noRing.add(problem);
  }
  const missed = await page.locator("[data-waiting]").evaluateAll((items) => items.map((item) => item.outerHTML.slice(0, 140)));
  return { missed, noRing: [...noRing] };
}

for (const role of Object.keys(rolePages) as Role[])
  test(`the keyboard reaches everything, with focus showing: ${role}`, async ({ page }) => {
    test.setTimeout(120_000);
    await start(page, role, rolePages[role][0] ?? "/account");
    for (const path of rolePages[role]) {
      await openAndSettle(page, path);
      expect.soft(await tabThrough(page), path).toEqual({ missed: [], noRing: [] });
    }
  });

for (const role of Object.keys(rolePages) as Role[])
  test(`with reduced motion nothing moves when a page opens: ${role}`, async ({ page }) => {
    test.setTimeout(90_000);
    await start(page, role, "/account");
    for (const path of rolePages[role]) {
      await page.goto(path, { waitUntil: "commit" });
      const moved = await page.evaluate(async () => {
        const last = new Map<Element, string>();
        const changes = new Map<Element, number>();
        const names = new Set<string>();
        const until = performance.now() + 1500;
        while (performance.now() < until) {
          for (const item of document.querySelectorAll("main *, header *")) {
            const now = `${getComputedStyle(item).transform} ${item.getAttribute("d") ?? ""}`;
            const before = last.get(item);
            // Going straight to the end is one change. Moving there is many.
            if (before !== undefined && before !== now) changes.set(item, (changes.get(item) ?? 0) + 1);
            if ((changes.get(item) ?? 0) > 2) names.add(item.outerHTML.slice(0, 120));
            last.set(item, now);
          }
          await new Promise(requestAnimationFrame);
        }
        return [...names];
      });
      expect.soft(moved, path).toEqual([]);
    }
  });

test("controls are at least 44px on a phone", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 360, height: 800 });
  await start(page, "employee", "/account");
  for (const { role, path } of signedInPages) {
    await page.evaluate((next) => {
      const session = JSON.parse(localStorage.getItem("workwell:session") ?? "{}") as object;
      localStorage.setItem("workwell:session", JSON.stringify({ ...session, role: next }));
    }, role);
    await openAndSettle(page, path);
    const small = await page.locator("button, a[href], input, select, textarea, summary").evaluateAll((items) =>
      items
        .filter((item) => item.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
        // A field can be pressed on its label too. Links inside a sentence are exempt.
        .filter((item) => !(item.matches("a") && getComputedStyle(item).display === "inline"))
        .map((item) => {
          // Small icons have a bigger press area around them.
          const around = getComputedStyle(item, "::after");
          const extra = around.position === "absolute" ? -(parseFloat(around.top) || 0) - (parseFloat(around.bottom) || 0) : 0;
          const height = (item.closest("label") ?? item).getBoundingClientRect().height + Math.max(0, extra);
          return { item, height };
        })
        .filter(({ height }) => height < 43.5)
        .map(({ item, height }) => `${Math.round(height)}px ${item.outerHTML.slice(0, 110)}`),
    );
    expect.soft([...new Set(small)], path).toEqual([]);
  }
});

const otherPages: [name: string, go: (page: Page) => Promise<void>][] = [
  ["sign in", (page) => open(page, "/login")],
  ["forgot password", (page) => open(page, "/forgot-password")],
  [
    "enter your code",
    async (page) => {
      await startWith(page, (data) => {
        personIn(data, "jordan").mfaEnabled = true;
      });
      await open(page, "/login");
      await signIn(page, "jordan.pike@redgum.example", PASSWORD);
      await expect(page).toHaveURL("/verify");
    },
  ],
  ["a used link", (page) => open(page, "/set-password/used")],
  ["page not found", (page) => open(page, "/nothing-here")],
  [
    "access is paused",
    async (page) => {
      await startWith(page, (data) => {
        for (const company of data.companies) company.status = "suspended";
      });
      await startSignedIn(page);
      await open(page, "/today");
      await expect(page.getByText("Access is paused").first()).toBeVisible();
    },
  ],
  ["what’s real, signed out", (page) => open(page, "/demo/whats-real")],
];
for (const [name, go] of otherPages) {
  test(`${name} never scrolls sideways`, async ({ page }) => {
    await go(page);
    for (const width of [360, 390, 768, 1024]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(100);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(extra, `${width}px`).toBeLessThanOrEqual(0);
    }
  });
  test(`${name} passes accessibility checks in light and dark`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await go(page);
    for (const colorScheme of ["light", "dark"] as const)
      for (const width of [1360, 390]) {
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        await page.setViewportSize({ width, height: 844 });
        await page.waitForTimeout(1200);
        const { violations } = await new AxeBuilder({ page }).analyze();
        const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`);
        expect.soft(found, `${colorScheme} ${width}px`).toEqual([]);
      }
  });
}
