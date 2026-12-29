import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type { AppData, LibraryDocument } from "../../src/domain/types";
import { changeRole, open, personIn, saved, startSignedIn, startWith } from "./helpers";

const posts = (page: Page) => page.getByRole("list", { name: "Posts", exact: true }).locator(":scope > li");
const main = (page: Page) => page.getByRole("main");
const profileA = (data: AppData) => {
  const profile = data.profiles["profile-a"];
  if (!profile) throw new Error("No profile-a");
  return profile;
};
const joined = (data: AppData) => {
  profileA(data).inCommunity = true;
};
const guide = (change: Partial<LibraryDocument>): LibraryDocument => ({
  id: "new",
  title: "Depot map",
  kind: "Guide",
  scope: "all",
  audience: "",
  role: "",
  body: "",
  link: "",
  file: null,
  allowDownload: true,
  opens: 0,
  ...change,
});

test("joining, posting, supporting and commenting are saved, and no employer shows", async ({ page }) => {
  await startSignedIn(page);
  await open(page, "/community");
  await expect(main(page)).toContainText("Prepped four rice boxes");
  await expect(main(page)).not.toContainText("Selling supplements");
  await page.getByLabel("Display name").fill("Kelpie");
  await page.getByRole("button", { name: "Join community" }).click();
  await expect(page.getByRole("alert")).toContainText("Someone already uses that name. Choose another.");
  await expect(page.getByLabel("Display name")).toBeFocused();
  await expect(page.getByLabel("Display name")).toHaveValue("Kelpie");
  await page.getByLabel("Display name").fill("Owlet");
  await page.getByRole("button", { name: "Join community" }).click();
  await expect(page.getByText("You’re posting as Owlet. Your employer is hidden.")).toBeVisible();

  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByRole("alert")).toContainText("Write something first");
  await page.getByLabel("Write a post").fill("Last night shift of the run");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByLabel("Write a post")).toHaveValue("");
  await expect(posts(page)).toHaveCount(4);
  await expect(posts(page).first()).toContainText("Tuesday 29 Dec, 1:20 am");

  await posts(page).first().getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Edit post").fill("Last shift of the run");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(posts(page).first()).toContainText("Last shift of the run");

  const support = page.getByRole("button", { name: /^Support \d+, post by Kelpie/ });
  await support.click();
  await expect(support).toHaveText("Support 13");
  await expect(support).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: /^Comments 1, post by Kelpie/ }).click();
  await page.getByLabel("Add a comment").fill("Mine have egg");
  await page.getByRole("button", { name: "Post comment" }).click();
  await expect(page.getByRole("list", { name: "Comments" }).getByRole("listitem")).toHaveCount(2);

  await page.reload();
  await expect(support).toHaveText("Support 13");
  await expect(page.getByRole("button", { name: /^Comments 2, post by Kelpie/ })).toBeVisible();
  for (const hidden of ["Red Gum", "Warehouse", "Jordan", "profile-"])
    expect(await main(page).innerHTML()).not.toContain(hidden);

  await posts(page).first().getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Post deleted")).toBeVisible();
  await expect(posts(page)).toHaveCount(3);
});

test("a report reaches moderation, and suspending hides the author until it is lifted", async ({ page }) => {
  await startSignedIn(page);
  await startWith(page, (data) => {
    joined(data);
    data.posts.push({
      id: "mine",
      profileId: "profile-a",
      displayName: "Night Heron",
      text: "Cheap boots, call me",
      createdAt: "2026-12-28T15:00:00.000Z",
      supports: 0,
      comments: [],
      reportReason: "Advertising",
      removed: false,
    });
  });
  await open(page, "/community");
  await page.getByRole("button", { name: "Report post by Tidewater" }).click();
  await expect(page.getByText("Reported. A moderator will review it.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Report post by Tidewater" })).toHaveCount(0);
  await page.waitForTimeout(500); // Saving waits 300 ms.

  await changeRole(page, "super");
  await open(page, "/platform/moderation");
  const queue = page.getByRole("list", { name: "To review" }).getByRole("listitem");
  await expect(queue).toHaveCount(3);
  expect(await main(page).innerHTML()).not.toMatch(/Red Gum|Jordan|profile-/);
  await page.getByRole("button", { name: "Keep it: post by Tidewater" }).click();
  await expect(queue).toHaveCount(2);
  await page.getByRole("button", { name: "Remove post by Bluegum22" }).click();
  await expect(queue).toHaveCount(1);
  await page.getByRole("button", { name: "Remove and suspend author: post by Night Heron" }).click();
  await expect(page.getByText("Nothing to review.")).toBeVisible();
  await page.waitForTimeout(500);

  await changeRole(page, "employee");
  await open(page, "/community");
  await expect(page.getByText("A moderator has suspended your access.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Publish" })).toHaveCount(0);

  await changeRole(page, "super");
  await open(page, "/platform/moderation");
  await page.getByRole("button", { name: "Lift suspension: Night Heron" }).click();
  await expect(page.getByRole("heading", { name: "Suspended from the community" })).toHaveCount(0);
  await page.waitForTimeout(500);
  await changeRole(page, "employee");
  await open(page, "/community");
  await expect(posts(page)).toHaveCount(2);
});

test("the feed shows 15 posts a page", async ({ page }) => {
  await startSignedIn(page);
  await startWith(page, (data) => {
    joined(data);
    const [post] = data.posts;
    if (post) for (let index = 0; index < 30; index++) data.posts.push({ ...post, id: `extra${index}`, comments: [] });
  });
  await open(page, "/community");
  await expect(posts(page)).toHaveCount(15);
  await expect(page.getByText("Showing 1 to 15 of 33 posts")).toBeVisible();
  await page.getByRole("button", { name: "Page 3" }).click();
  await expect(posts(page)).toHaveCount(3);
});

test("documents follow the access rules, open in place and download", async ({ page }) => {
  await startSignedIn(page);
  await startWith(page, (data) => {
    data.documents.push(
      guide({
        title: "Site picture",
        file: { fileId: "f1", name: "site.png", mimeType: "image/png" },
        allowDownload: false,
        link: "https://example.com/site",
      }),
      guide({ id: "lost", title: "Lost file", file: { fileId: "nope", name: "lost.pdf", mimeType: "application/pdf" } }),
      guide({ id: "other", title: "Linehaul only", audience: "Linehaul" }),
      guide({ id: "admin", title: "For admins", role: "company" }),
    );
  });
  await open(page, "/documents");
  await expect(page.getByText("Guides for everyone, plus resources from Red Gum Logistics.")).toBeVisible();
  const list = page.getByRole("list", { name: "Documents" });
  await expect(list.getByRole("heading")).toHaveText([
    "Sleeping well after night shift",
    "Stretch card for drivers",
    "Depot gym access",
    "Site picture",
    "Lost file",
  ]);
  await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 40;
    const blob = await new Promise<Blob | null>((done) => {
      canvas.toBlob(done);
    });
    await new Promise<void>((done, fail) => {
      const request = indexedDB.open("workwell", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("files");
      request.onerror = () => {
        fail(new Error("No database"));
      };
      request.onsuccess = () => {
        const change = request.result.transaction("files", "readwrite");
        change.objectStore("files").put(blob, "f1");
        change.oncomplete = () => {
          request.result.close();
          done();
        };
      };
    });
  });

  await page.getByRole("button", { name: "Open Site picture" }).click();
  await expect(page.getByRole("img", { name: "Site picture" })).toBeVisible();
  await expect(page.getByText("Viewing only. Downloads are turned off.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open the link" })).toHaveAttribute("rel", "noopener noreferrer");

  await page.getByRole("button", { name: "Open Lost file" }).click();
  await page.getByRole("button", { name: "Download file" }).click();
  await expect(page.getByRole("alert")).toContainText("This file was added in another browser");

  await page.getByLabel("Search documents").fill("stretch");
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await page.getByRole("button", { name: "Open Stretch card for drivers" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download as text" }).click();
  expect((await download).suggestedFilename()).toBe("Stretch card for drivers.txt");
  await page.getByLabel("Search documents").fill("zebra");
  await expect(page.getByText("No documents match “zebra”.")).toBeVisible();
});

test("another company sees its own documents, not these", async ({ page }) => {
  await startSignedIn(page, "employee", "tess", "b");
  await open(page, "/documents");
  const list = page.getByRole("list", { name: "Documents" });
  await expect(list).toContainText("Staff kitchen hours");
  await expect(list).not.toContainText("Depot gym access");
});

test("your details are saved, and used on Today, Targets and in the directory", async ({ page }) => {
  await startSignedIn(page, "employee", "jordan");
  await open(page, "/you");
  await page.getByLabel("First name").fill("");
  await page.getByRole("button", { name: "Save my details" }).click();
  await expect(page.getByRole("alert")).toContainText("Enter your first name");
  await expect(page.getByLabel("First name")).toBeFocused();
  await page.getByLabel("First name").fill("Jo");
  await page.getByLabel("Last name").fill("Nguyen");
  await page.getByLabel("Preferred name").fill("JJ");
  await page.getByLabel("Gender").selectOption("Non-binary");
  await page.getByLabel("Weight (kg)").fill("300");
  await page.getByRole("button", { name: "Save my details" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Enter a weight from 35 to 250 kg" })).toBeVisible();
  await expect(page.getByLabel("Last name")).toHaveValue("Nguyen");
  await page.getByLabel("Weight (kg)").fill("82.5");
  await page.getByRole("button", { name: "Save my details" }).click();
  await expect(page.getByText("Your details are saved")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Gender")).toHaveValue("non-binary");
  await expect(page.getByLabel("Weight (kg)")).toHaveValue("82.5");
  await page.getByRole("link", { name: "Open Targets" }).click();
  await expect(page.getByLabel("Weight (kg)")).toHaveValue("82.5");
  await page.getByRole("link", { name: "Today" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(", JJ");
  const person = (await saved(page)).people.find(({ id }) => id === "jordan");
  expect(person).toMatchObject({ firstName: "Jo", lastName: "Nguyen" });
});

test("shift times, presets and the strip are saved", async ({ page }) => {
  await startSignedIn(page);
  await open(page, "/you");
  await expect(page.getByRole("img", { name: /^Your wellness day from 3:00 pm\. Shift 7:00 pm to 7:00 am\./ })).toBeVisible();
  await page.getByRole("button", { name: "Morning" }).click();
  await expect(page.getByText("Morning shift times set")).toBeVisible();
  await expect(page.getByLabel("Shift starts")).toHaveValue("06:00");

  await page.getByLabel("Sleep from").fill("");
  await page.getByRole("button", { name: "Save my day" }).click();
  await expect(page.getByRole("alert")).toContainText("Enter a time");
  await expect(page.getByLabel("Sleep from")).toBeFocused();
  await page.getByLabel("Sleep from").fill("20:30");
  // This start time puts 1:20 am in the next wellness day, which isn't a new day beginning.
  await page.getByLabel("My day starts at").fill("00:30");
  await page.getByLabel("Time zone").selectOption("Sydney");
  await page.getByRole("button", { name: "Save my day" }).click();
  await expect(page.getByText("Your day is saved")).toBeVisible();
  await expect(page.getByText("A new wellness day has started")).toHaveCount(0);
  await expect(page.getByRole("img", { name: /^Your wellness day from 12:30 am.*Sleep 8:30 pm to 5:00 am.*It is now 2:20 am/ })).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Time zone")).toHaveValue("Sydney");
  await page.getByRole("switch", { name: "Use my shift times to plan my day" }).click();
  await expect(page.getByLabel("Shift starts")).toHaveCount(0);
  await expect(page.getByLabel("Sleep from")).toHaveValue("20:30");
});

test("quiet hours hold a reply, and Today follows its switches", async ({ page }) => {
  await startSignedIn(page);
  await open(page, "/you");
  await page.getByLabel("Quiet from").fill("");
  await expect(page.getByText("Enter a time")).toBeVisible();
  await page.getByLabel("Quiet from").fill("00:00");
  await page.getByLabel("Quiet until").fill("06:00");
  await expect(page.getByRole("switch", { name: "Security alerts (always on)" })).toBeDisabled();
  await page.getByRole("switch", { name: "Show recent badges" }).click();
  await page.getByRole("link", { name: "Today" }).click();
  await expect(page.getByRole("heading", { name: "Energy", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Latest badge" })).toHaveCount(0);

  // A goal finished during quiet hours gives a badge, and its message waits.
  await page.getByRole("link", { name: "Challenges", exact: true }).click();
  await page.getByRole("button", { name: "Join challenge: Five days of logging" }).click();
  await page.getByRole("link", { name: /^Notifications/ }).click();
  await expect(page.getByText("1 held until your quiet hours end.")).toBeVisible();
  await page.getByRole("button", { name: "+6 hours" }).click();
  await expect(page.getByRole("listitem").getByText("Badge earned: Challenge finisher")).toBeVisible();
});

test("someone new to the community starts with an empty name", async ({ page }) => {
  await startSignedIn(page, "employee", "luca");
  await startWith(page, (data) => {
    personIn(data, "luca").status = "Active";
  });
  await open(page, "/community");
  await page.getByRole("button", { name: "Join community" }).click();
  await expect(page.getByRole("alert")).toContainText("Choose a display name with at least 3 characters");
});

const pages = ["/community", "/documents", "/you", "/platform/moderation"] as const;
async function eachPage(page: Page, check: (path: string) => Promise<void>) {
  await startSignedIn(page);
  await startWith(page, (data) => {
    joined(data);
    data.communitySuspensions["name:gum"] = "Gum";
  });
  await open(page);
  for (const path of pages) {
    await changeRole(page, path.startsWith("/platform") ? "super" : "employee");
    await open(page, path);
    await expect(page).toHaveURL(path);
    if (path === "/community") await page.getByRole("button", { name: /^Comments 1/ }).click();
    if (path === "/documents") await page.getByRole("button", { name: /^Open Sleeping/ }).click();
    await check(path);
  }
}

for (const width of [360, 390, 768, 1024])
  test(`the Phase 7 pages never scroll sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await eachPage(page, async (path) => {
      const extra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(extra, path).toBeLessThanOrEqual(0);
    });
  });

for (const colorScheme of ["light", "dark"] as const)
  for (const width of [1360, 390])
    test(`the Phase 7 pages pass accessibility checks in ${colorScheme} at ${width}px`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 900 });
      await eachPage(page, async (path) => {
        // The panels fade in even with reduced motion.
        await page.waitForTimeout(1200);
        if (process.env["SHOTS"])
          await page.screenshot({
            path: `${process.env["SHOTS"]}/${path.replace(/\W/g, "")}-${colorScheme}-${width}.png`,
            fullPage: true,
          });
        const { violations } = await new AxeBuilder({ page }).analyze();
        const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`);
        expect.soft(found, path).toEqual([]);
      });
    });
