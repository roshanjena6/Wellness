import { expect, test } from "@playwright/test";
import { changeRole, checkLayout, main, open, saved, startSignedIn, startWith } from "./helpers";

test("a program is checked, published, edited and hidden, and employees see each change", async ({ page }) => {
  await startSignedIn(page, "coach");
  await open(page, "/coach/programs");
  await page.getByRole("button", { name: "New program" }).click();
  await page.getByLabel("Title").fill("Wind down");
  await page.getByRole("button", { name: "Publish program" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Add a title, at least one exercise, 1 to 52 weeks and 1 to 7 sessions",
  );
  await expect(page.getByRole("group", { name: "Exercises" })).toBeFocused();
  await expect(page.getByLabel("Title")).toHaveValue("Wind down");
  await page.getByRole("switch", { name: "Goblet squat" }).click();
  await page.getByRole("button", { name: "Publish program" }).click();
  await expect(page.getByText("Program published")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "New program" })).toBeFocused();

  await page.getByRole("button", { name: "Edit Wind down" }).click();
  await expect(page.getByLabel("Title")).toBeFocused();
  await expect(page.getByRole("switch", { name: "Goblet squat" })).toBeChecked();
  await page.getByLabel("Title").fill("Wind down slowly");
  await page.getByRole("button", { name: "Save program" }).click();
  await page.getByRole("button", { name: "Hide Unwind after nights" }).click();
  await expect(page.getByRole("button", { name: "Publish Unwind after nights" })).toBeVisible();

  expect((await saved(page)).programs[0]).toMatchObject({ title: "Wind down slowly", equipment: "Dumbbells" });
  await changeRole(page, "employee");
  await open(page, "/train/programs");
  await expect(main(page)).toContainText("Wind down slowly");
  await expect(main(page)).not.toContainText("Unwind after nights");
});

test("a hidden program stays with someone already doing it", async ({ page }) => {
  await startWith(page, (data) => {
    for (const program of data.programs) program.published = false;
  });
  await startSignedIn(page, "employee", "jordan");
  await open(page, "/train/program");
  await expect(main(page)).toContainText("Strong before shift");
});

test("an exercise is added, reaches the library, and can be edited", async ({ page }) => {
  await startSignedIn(page, "coach");
  await open(page, "/coach/exercises");
  await expect(page.getByText("None yet. The library starts with 8 built-in exercises.")).toBeVisible();
  await page.getByRole("button", { name: "New exercise" }).click();
  await page.getByLabel("Name").fill("Band pull-apart");
  await page.getByLabel("Muscle group").fill("Back");
  await page.getByLabel("Gear").selectOption("Band");
  await page.getByLabel("Instructions").fill("Pull the band apart at chest height.");
  await page.getByLabel("Video link (optional)").fill("http://video.example");
  await page.getByRole("button", { name: "Save exercise" }).click();
  await expect(page.getByRole("alert")).toContainText("Links need to start with https://");
  await expect(page.getByLabel("Video link (optional)")).toBeFocused();
  await page.getByLabel("Video link (optional)").fill("https://video.example/1");
  await page.getByRole("button", { name: "Save exercise" }).click();
  await expect(page.getByText("Exercise saved")).toBeVisible();
  await page.getByRole("button", { name: "Edit Band pull-apart" }).click();
  await page.getByLabel("Safety note").fill("Keep your shoulders down.");
  await page.getByRole("button", { name: "Save exercise" }).click();
  await saved(page);
  await changeRole(page, "employee");
  await open(page, "/train/exercises");
  const tile = page.getByRole("listitem").filter({ hasText: "Band pull-apart" });
  await expect(tile).toContainText("Safety: Keep your shoulders down.");
  await expect(tile.getByRole("link", { name: /Watch the video/ })).toHaveAttribute("href", "https://video.example/1");
});

test("a recipe with a photo is shrunk, and shows for employees", async ({ page }) => {
  await startSignedIn(page, "coach");
  await open(page, "/coach/recipes");
  await page.getByRole("button", { name: "New recipe" }).click();
  await page.getByLabel("Title").fill("Rice and eggs");
  await page.getByRole("button", { name: "Publish recipe" }).click();
  await expect(page.getByRole("alert")).toContainText("Fill in every field to publish");
  await expect(page.getByLabel("Protein (g)")).toBeFocused();
  await page.getByLabel("Protein (g)").fill("20");
  await page.getByLabel("Carbohydrates (g)").fill("50");
  await page.getByLabel("Fat (g)").fill("10");
  await page.getByLabel("Ingredients, separated by semicolons").fill("1 cup rice; 2 eggs");
  await page.getByLabel("Method").fill("Cook the rice. Fry the eggs.");
  const photo = page.getByLabel("Photo", { exact: true });
  await photo.setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: Buffer.from("not a picture") });
  await page.getByRole("button", { name: "Publish recipe" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "That photo couldn’t be read. Try another." })).toBeVisible();
  const picture = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1800;
    canvas.height = 1200;
    canvas.getContext("2d")?.fillRect(0, 0, 1800, 1200);
    return canvas.toDataURL("image/png").split(",")[1] ?? "";
  });
  await photo.setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: Buffer.from(picture, "base64") });
  await page.getByRole("button", { name: "Publish recipe" }).click();
  await expect(page.getByText("Recipe published")).toBeVisible();
  expect((await saved(page)).recipes[0]).toMatchObject({ calories: 370, ingredients: ["1 cup rice", "2 eggs"] });
  await changeRole(page, "employee");
  await open(page, "/eat/recipes");
  const image = page.getByRole("img", { name: "Rice and eggs" });
  await expect(image).toBeVisible();
  expect(await image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBe(900);
});

test("a meal plan reaches employees, and a hidden recipe stays in it", async ({ page }) => {
  await startSignedIn(page, "coach");
  await open(page, "/coach/meal-plans");
  await page.getByRole("button", { name: "New meal plan" }).click();
  await page.getByRole("button", { name: "Publish meal plan" }).click();
  await expect(page.getByRole("alert")).toContainText("Add a name");
  await page.getByLabel("Name").fill("Rotating roster");
  await page.getByRole("group", { name: "Meal 2" }).getByLabel("Serves").fill("9");
  await page.getByRole("button", { name: "Publish meal plan" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Enter between 0.5 and 6 serves" })).toBeVisible();
  await page.getByRole("group", { name: "Meal 2" }).getByLabel("Serves").fill("2");
  await page.getByRole("button", { name: "Publish meal plan" }).click();
  await expect(page.getByText("Meal plan published")).toBeVisible();
  await page.getByRole("link", { name: "Recipes" }).click();
  await page.getByRole("button", { name: "Hide Overnight oats with banana" }).click();
  await page.getByRole("link", { name: "Meal plans" }).click();
  await page.getByRole("button", { name: "New meal plan" }).click();
  await expect(page.getByRole("group", { name: "Meal 1" }).getByLabel("Recipe")).not.toContainText("Overnight oats");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Edit Rotating roster" }).click();
  await expect(page.getByRole("group", { name: "Meal 1" }).getByLabel("Recipe")).toHaveValue("r1");
  await saved(page);
  await changeRole(page, "employee");
  await open(page, "/eat/plans");
  await expect(main(page)).toContainText("Rotating roster");
  await expect(main(page)).toContainText("Overnight oats with banana");
  await open(page, "/eat/recipes");
  await expect(main(page)).toContainText("Chicken and brown rice box");
  await expect(main(page)).not.toContainText("Overnight oats with banana");
});

for (const path of ["programs", "exercises", "recipes", "meal-plans"])
  checkLayout("coach", `/coach/${path}`, async (page) => {
    await main(page).getByRole("button", { name: /^New / }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });
