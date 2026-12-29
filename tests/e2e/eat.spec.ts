import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { open, startSignedIn, startWith } from "./helpers";

test.beforeEach(async ({ page }) => {
  await startSignedIn(page);
});

const total = (page: Page, text: string) => expect(page.getByText(text, { exact: true }).first()).toBeAttached();
const lookUp = async (page: Page, code: string) => {
  await page.getByLabel("Or type the number").fill(code);
  await page.getByRole("button", { name: "Look up" }).click();
};
const samplePicture = (page: Page) => page.getByRole("img", { name: "Sample barcode 2000000000015" });

test("searches, logs and changes food, and the total follows at once", async ({ page }) => {
  await open(page, "/eat/log");
  const foods = page.getByRole("list", { name: "Foods" }).getByRole("listitem");
  await expect(foods).toHaveCount(5);
  await total(page, "385 Cal");
  await page.getByLabel("Search foods").fill("muesli bar");
  await page.getByRole("button", { name: "Add Muesli bar" }).click();
  await page.getByLabel("Serves", { exact: true }).fill("0.2");
  await page.getByRole("button", { name: "Log food" }).click();
  await expect(page.getByRole("alert")).toContainText("Enter between 0.25 and 20 serves");
  await expect(page.getByLabel("Serves", { exact: true })).toHaveValue("0.2");
  await page.getByLabel("Serves", { exact: true }).fill("2");
  await page.getByLabel("Meal").selectOption("Snack");
  await page.getByRole("button", { name: "Log food" }).click();
  await expect(page.getByText("Muesli bar logged")).toBeVisible();
  await total(page, "695 Cal");

  const serves = page.getByLabel("Serves of Muesli bar");
  await serves.fill("1");
  await total(page, "540 Cal");
  await serves.fill("21");
  await serves.press("Enter");
  // The earlier message may still be fading out.
  await expect(page.getByRole("alert").last()).toContainText("Enter between 0.25 and 20 serves");
  await expect(serves).toHaveValue("21");
  await expect(serves).toHaveAttribute("aria-invalid", "true");
  await total(page, "540 Cal");
  await serves.fill("3");
  await page.getByRole("button", { name: "Delete Banana" }).click();
  await expect(page.getByText("Food deleted")).toBeVisible();
  await page.reload();
  await expect(serves).toHaveValue("3");
  await total(page, "745 Cal");
  await page.getByLabel("Search foods").fill("zzz");
  await expect(page.getByText("No match. Add it as your own food below.")).toBeVisible();
});

for (const width of [1360, 390])
  test(`a long day scrolls inside its panel at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await startWith(page, (data) => {
      const log = data.profiles["profile-a"]?.foodLog ?? [];
      const entry = [...log].sort((a, b) => b.loggedAt.localeCompare(a.loggedAt))[0];
      if (!entry) throw new Error("No food in the sample data");
      for (let extra = 0; extra < 15; extra++) log.push({ ...entry, id: `extra-${extra}`, name: `Extra ${extra}` });
    });
    await open(page, "/eat/log");
    const list = page.getByRole("region", { name: "Logged food" });
    const panel = page.locator("section").filter({ has: list });
    const height = async () => Math.round((await panel.boundingBox())?.height ?? 0);
    const rows = list.getByRole("listitem");
    await expect(list).toBeVisible();
    const [count, before] = [await rows.count(), await height()];
    expect(count).toBeGreaterThan(15);
    expect(await list.evaluate((box) => box.scrollHeight - box.clientHeight)).toBeGreaterThan(100);
    await rows.last().scrollIntoViewIfNeeded();
    expect(await list.evaluate((box) => box.scrollTop)).toBeGreaterThan(100);

    await page.getByRole("button", { name: "Add Banana" }).click();
    await page.getByRole("button", { name: "Log food" }).click();
    await expect(rows).toHaveCount(count + 1);
    // The new food is on top, and the list goes back up to it.
    await expect.poll(() => list.evaluate((box) => box.scrollTop)).toBe(0);
    await expect(rows.first()).toContainText("Banana");
    await expect.poll(height).toBe(before);
    if (process.env["SHOTS"]) await page.screenshot({ path: `${process.env["SHOTS"]}/long-day-${width}.png`, fullPage: true });
  });

test("the arrows go back 30 days, and new food goes on the day shown", async ({ page }) => {
  await open(page, "/eat/log");
  const earlier = page.getByRole("button", { name: "Earlier day" });
  const later = page.getByRole("button", { name: "Later day" });
  await expect(later).toBeDisabled();
  for (let day = 0; day < 30; day++) await earlier.click();
  await expect(earlier).toBeDisabled();
  await expect(page.getByRole("heading", { name: "Saturday 28 Nov" })).toBeVisible();
  await expect(page.getByText("Nothing logged. Add food and it goes on this day.")).toBeVisible();
  await page.getByRole("button", { name: "Add Banana" }).click();
  await page.getByRole("button", { name: "Log food" }).click();
  await expect(page.getByText("Banana logged for Saturday 28 Nov")).toBeVisible();
  await total(page, "105 Cal");
  await later.click();
  await expect(page.getByRole("heading", { name: "Sunday 29 Nov" })).toBeVisible();
});

test("typed barcodes: wrong, found, and new", async ({ page }) => {
  await open(page, "/eat/log");
  await lookUp(page, "1234567890123");
  await expect(page.getByRole("alert")).toContainText(
    "That isn’t a valid 13-digit barcode. Check the number and try again.",
  );
  await expect(page.getByLabel("Or type the number")).toHaveValue("1234567890123");

  await lookUp(page, "2000000000015");
  await expect(page.getByText("Found Tuna in springwater")).toBeVisible();
  await expect(page.getByLabel("Serves", { exact: true })).toBeFocused();

  await lookUp(page, "9300000000019");
  await expect(page.getByText("New product. Add its details below.")).toBeVisible();
  await expect(page.getByText(/Barcode 9300000000019 isn’t in the prototype’s list/)).toBeVisible();
  await expect(page.getByLabel("Name", { exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Save food" }).click();
  await expect(page.getByRole("alert")).toContainText("Enter a name, and protein, carbs and fat from 0 to 500 g");
  await page.getByLabel("Name", { exact: true }).fill("Canteen curry");
  await page.getByLabel("Protein (g)").fill("20");
  await page.getByLabel("Carbs (g)").fill("50");
  await page.getByLabel("Fat (g)").fill("10");
  await page.getByRole("button", { name: "Save food" }).click();
  await expect(page.getByText("Canteen curry saved")).toBeVisible();
  await expect(page.getByText(/370 Cal\. Protein 20 g, carbs 50 g, fat 10 g\. Entered by you\./)).toBeVisible();
  await page.reload();
  await lookUp(page, "9300000000019");
  await expect(page.getByText("Found Canteen curry")).toBeVisible();
});

test("reads a barcode from a photo, and says when there is none", async ({ page }) => {
  let scripts = 0;
  page.on("request", (request) => {
    if (request.resourceType() === "script") scripts++;
  });
  await open(page, "/eat/log");
  await page.getByRole("button", { name: "Show a sample barcode" }).click();
  // The panel fades in when the page opens. A picture taken too early is nearly blank.
  await expect(page.locator("section").filter({ has: samplePicture(page) })).toHaveCSS("opacity", "1");
  const barcode = await samplePicture(page).screenshot();
  const empty = await page.getByRole("heading", { name: "Your own food" }).screenshot();
  const before = scripts;
  const photo = page.getByLabel("Scan a photo");
  await photo.setInputFiles({ name: "tin.png", mimeType: "image/png", buffer: barcode });
  await expect(page.getByText("Found Tuna in springwater")).toBeVisible({ timeout: 15_000 });
  // The scanner is big, so its code waits until someone scans.
  expect(scripts).toBeGreaterThan(before);
  await photo.setInputFiles({ name: "empty.png", mimeType: "image/png", buffer: empty });
  await expect(page.getByRole("alert")).toContainText(
    "No barcode found in that photo. Get closer, keep it flat and try again.",
  );
  await photo.setInputFiles({ name: "broken.png", mimeType: "image/png", buffer: Buffer.from("not a picture") });
  await expect(page.getByText("That photo couldn’t be scanned. Type the number instead.")).toBeVisible();
});

test("reads a barcode from the camera, then turns it off", async ({ page }) => {
  // Films the sample barcode on the page instead of using a real camera.
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = Object.assign(document.createElement("canvas"), { width: 640, height: 480 });
      const context = canvas.getContext("2d");
      const state = window as unknown as { tracks: MediaStreamTrack[]; showCode: boolean };
      const drawn = document.querySelector('svg[aria-label^="Sample barcode"]');
      const picture = new Image();
      if (drawn) {
        const copy = drawn.cloneNode(true) as Element;
        copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        copy.setAttribute("width", "500");
        copy.setAttribute("height", "240");
        picture.src = `data:image/svg+xml,${encodeURIComponent(copy.outerHTML)}`;
        await picture.decode();
      }
      setInterval(() => {
        if (!context) return;
        context.fillStyle = "white";
        context.fillRect(0, 0, 640, 480);
        if (state.showCode) context.drawImage(picture, 70, 120, 500, 240);
      }, 50);
      const stream = canvas.captureStream(20);
      state.tracks = stream.getTracks();
      return stream;
    };
  });
  const trackStates = () =>
    page.evaluate(() => (window as unknown as { tracks: MediaStreamTrack[] }).tracks.map((track) => track.readyState));
  await open(page, "/eat/log");
  await page.getByRole("button", { name: "Show a sample barcode" }).click();
  const start = page.getByRole("button", { name: "Scan with camera" });
  await start.click();
  await expect(page.getByText("Camera is on. Hold the barcode inside the frame.")).toBeVisible();
  await page.getByRole("button", { name: "Stop camera" }).click();
  await expect(start).toBeVisible();
  expect(await trackStates()).toEqual(["ended"]);

  await start.click();
  await expect(page.getByLabel("Live camera picture")).toBeVisible();
  await page.evaluate(() => {
    (window as unknown as { showCode: boolean }).showCode = true;
  });
  await expect(page.getByText("Found Tuna in springwater")).toBeVisible({ timeout: 15_000 });
  await expect(start).toBeVisible();
  expect(await trackStates()).toEqual(["ended"]);

  await page.evaluate(() => {
    (window as unknown as { showCode: boolean }).showCode = false;
  });
  await start.click();
  await expect(page.getByLabel("Live camera picture")).toBeVisible();
  await page.getByRole("link", { name: "Recipes" }).click();
  await expect(page.getByRole("list", { name: "Recipes" })).toBeVisible();
  expect(await trackStates()).toEqual(["ended"]);
});

for (const [error, message] of [
  ["NotAllowedError", "The camera is blocked here. Allow it and try again, or scan a photo or type the number."],
  ["NotFoundError", "No camera was found. Scan a photo or type the number instead."],
] as const)
  test(`explains a camera ${error}`, async ({ page }) => {
    await page.addInitScript((name) => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("", name));
    }, error);
    await open(page, "/eat/log");
    await page.getByRole("button", { name: "Scan with camera" }).click();
    await expect(page.getByText(message)).toBeVisible();
    await expect(page.getByRole("button", { name: "Scan with camera" })).toBeEnabled();
  });

test("meal plans can be saved, copied, edited, logged and deleted", async ({ page }) => {
  await open(page, "/eat/plans");
  await page.getByRole("button", { name: "Save to favourites: Early start" }).click();
  await expect(page.getByRole("heading", { level: 2 }).first()).toHaveText("Early start");
  await page.getByRole("button", { name: "Copy and edit Night shift steady" }).click();
  const name = page.getByLabel("Plan name");
  await expect(name).toBeFocused();
  await expect(name).toHaveValue("My night shift steady");
  await name.fill("");
  await name.press("Enter");
  await expect(page.getByRole("alert")).toContainText("Enter a plan name");
  await name.fill("Nights");
  await name.press("Enter");
  await expect(page.getByText("Plan renamed")).toBeVisible();

  const plan = page.locator("section").filter({ has: name });
  await plan.getByLabel("Serves").first().fill("2");
  await expect(plan.getByText("1,940 Cal a day. Protein 110 g.")).toBeVisible();
  await plan.getByLabel("Serves").first().fill("7");
  await plan.getByLabel("Serves").first().press("Tab");
  // The earlier message may still be fading out.
  await expect(page.getByRole("alert").filter({ hasText: "Enter between 0.5 and 6 serves" })).toBeVisible();
  await plan.getByLabel("Serves").first().fill("2");
  await plan.getByLabel("When").first().selectOption("Evening");
  await plan.getByLabel("Recipe").first().selectOption("Tofu rice bowl");
  await plan.getByRole("button", { name: "Add a meal" }).click();
  await expect(plan.getByRole("listitem")).toHaveCount(5);
  await plan.getByRole("button", { name: "Remove Lentil and pumpkin soup" }).click();
  await expect(plan.getByRole("listitem")).toHaveCount(4);
  await plan.getByRole("button", { name: "Log meal: Tofu rice bowl" }).click();
  await expect(page.getByText("Tofu rice bowl logged")).toBeVisible();

  await page.reload();
  await expect(name).toHaveValue("Nights");
  await expect(plan.getByLabel("When").first()).toHaveValue("Evening");
  await page.getByRole("button", { name: "Delete plan Nights" }).click();
  await expect(name).toHaveCount(0);
  await page.getByRole("link", { name: "Food log" }).click();
  await expect(page.getByLabel("Serves of Tofu rice bowl")).toHaveValue("2");
  await total(page, "1,345 Cal");
});

test("a recipe opens and logs one serve", async ({ page }) => {
  await open(page, "/eat/recipes");
  await expect(page.getByRole("list", { name: "Recipes" }).locator("> li")).toHaveCount(8);
  await page.getByRole("button", { name: "Open Egg and spinach wrap" }).click();
  await expect(page.getByRole("heading", { name: "Ingredients" })).toBeVisible();
  await expect(page.getByText("WorkWell estimate, per serve.")).toBeVisible();
  await page.getByRole("button", { name: "Log one serve" }).click();
  await expect(page.getByText("Egg and spinach wrap logged")).toBeVisible();
  await page.getByRole("link", { name: "Food log" }).click();
  await total(page, "770 Cal");
});

test("the calculator gives the check values, and its target is used in the food log", async ({ page }) => {
  await open(page, "/eat/targets");
  for (const value of ["1,587 Cal", "2,182 Cal", "2,180 Cal"])
    await expect(page.getByRole("cell", { name: value })).toBeVisible();
  const save = page.getByRole("button", { name: "Save as my target" });
  await page.getByLabel("Age").fill("17");
  await expect(
    page.getByText("Enter an age from 18 to 90, height from 130 to 220 cm and weight from 35 to 250 kg."),
  ).toBeVisible();
  await expect(save).toBeDisabled();
  await page.getByLabel("Age").fill("38");
  await page.getByRole("slider", { name: "Protein" }).fill("35");
  await expect(page.getByText("Carbohydrates make up the other 35%.")).toBeVisible();
  await page.getByLabel("Goal").selectOption("Gain slowly");
  await expect(page.getByRole("cell", { name: "2,400 Cal" })).toBeVisible();
  await save.click();
  await expect(page.getByText("Target saved")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Goal")).toHaveValue("1.1");
  await expect(page.getByText("Protein: 35%")).toBeVisible();
  await page.getByRole("link", { name: "Food log" }).click();
  await expect(page.getByText("of 2,400 Cal")).toBeVisible();
});

test("a new account sees helpful empty states", async ({ page }) => {
  await startWith(page, (data) => {
    const profile = data.profiles["profile-a"];
    if (profile) Object.assign(profile, { foodLog: [], target: null });
    data.recipes = [];
    data.mealPlans = [];
  });
  await open(page, "/eat/log");
  await expect(page.getByText("Nothing logged. Add food and it goes on this day.")).toBeVisible();
  await expect(page.getByText("logged", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Meal plans" }).click();
  await expect(page.getByRole("heading", { name: "No meal plans yet" })).toBeVisible();
  await page.getByRole("link", { name: "Recipes" }).click();
  await expect(page.getByRole("heading", { name: "No recipes yet" })).toBeVisible();
});

const tabs = ["log", "plans", "recipes", "targets"];
/** Opens what each tab can show. */
const openSomething = async (page: Page, tab: string) => {
  if (tab === "log") {
    await page.getByRole("button", { name: "Add Banana" }).click();
    await page.getByRole("button", { name: "Show a sample barcode" }).click();
  }
  if (tab === "plans") await page.getByRole("button", { name: "Copy and edit Early start" }).click();
  if (tab === "recipes") await page.getByRole("button", { name: /^Open / }).first().click();
};

for (const width of [360, 390, 768, 1024])
  test(`Eat never scrolls sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const tab of tabs) {
      await open(page, `/eat/${tab}`);
      await openSomething(page, tab);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect.soft(extra, tab).toBe(0);
    }
  });

for (const colorScheme of ["light", "dark"] as const)
  for (const width of [1360, 390])
    test(`Eat passes accessibility checks in ${colorScheme} at ${width}px`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 844 });
      for (const tab of tabs) {
        await open(page, `/eat/${tab}`);
        await openSomething(page, tab);
        // The title fades in even with reduced motion.
        await page.waitForTimeout(1200);
        const { violations } = await new AxeBuilder({ page }).analyze();
        const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html.slice(0, 120)).join(" | ")}`);
        expect.soft(found, tab).toEqual([]);
      }
    });
