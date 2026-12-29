import { expect, test, type Page } from "@playwright/test";
import { changeRole, chartData, checkLayout, main, open, saved, startSignedIn } from "./helpers";

const kpi = (page: Page, name: string) =>
  main(page).locator("div").filter({ has: page.getByRole("heading", { name, exact: true, level: 2 }) }).last();
const chooseCompany = async (page: Page, name: RegExp) => {
  await page.getByRole("button", { name: /^Company: / }).click();
  await page.getByRole("option", { name }).click();
};
const goTo = (page: Page, name: string) => page.getByRole("link", { name, exact: true }).click();

test("the overview shows the totals, changes with the dates, and recovers from an error", async ({ page }) => {
  await startSignedIn(page, "super", "lin");
  await open(page, "/platform/overview");
  await expect(kpi(page, "Companies")).toContainText("1 joined in this period");
  await expect(kpi(page, "Total employees")).toContainText("499");
  await expect(kpi(page, "Total employees")).toContainText("Up 28% on the previous 6 months");
  // A group too small in any month shown is left out, so this is lower than in the prototype.
  await expect(kpi(page, "Monthly active users")).toContainText("293");
  await expect(kpi(page, "Active rate")).toContainText("62%");
  await expect(kpi(page, "Active rate")).toContainText("Up 9 points");
  await expect(main(page)).toContainText("Jul 2026 to Dec 2026. The current month is to date.");
  await page.getByRole("button", { name: "3 months" }).click();
  await expect(main(page)).toContainText("Oct 2026 to Dec 2026.");
  await expect(main(page)).toContainText("No new companies");
  await chartData(page, /Request fails/);
  await expect(page.getByText("Didn’t load", { exact: true })).toHaveCount(4);
  await page.getByRole("button", { name: "Try again" }).first().click();
  await expect(kpi(page, "Total employees")).toContainText("499");
  await chartData(page, /No data yet/);
  await expect(kpi(page, "Total employees")).toContainText("No data yet");
});

test("a new company starts empty and separate", async ({ page }) => {
  await startSignedIn(page, "super");
  await open(page, "/platform/companies");
  await page.getByRole("button", { name: "Add a company" }).click();
  await page.getByLabel("Name").fill("red gum logistics");
  await page.getByRole("button", { name: "Add company" }).click();
  await expect(page.getByRole("alert")).toContainText("A company with that name already exists");
  await page.getByLabel("Name").fill("Acme Mining");
  await page.getByLabel("Main colour", { exact: true }).fill("green");
  await page.getByRole("button", { name: "Add company" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Enter a valid HEX colour, such as #2C7965" })).toBeVisible();
  await page.getByLabel("Main colour", { exact: true }).fill("#7A2E1F");
  await page.getByRole("button", { name: "Add company" }).click();
  await expect(page.getByText("Acme Mining added")).toBeVisible();
  const tiles = page.getByRole("list", { name: "Companies" }).getByRole("listitem");
  await expect(tiles).toHaveCount(5);
  await expect(tiles.last()).toContainText("Sydney time. Joined Dec 2026.");
  await expect(tiles.last()).toContainText("0 people, 0 active");
  await expect(tiles.first()).toContainText("4 people, ");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await goTo(page, "Overview");
  const engagement = page.locator("section").filter({ has: page.getByRole("heading", { name: "Engagement by company" }) });
  await expect(engagement).toContainText("Acme Mining (no people yet)");
  if (process.env["SHOTS"]) await engagement.screenshot({ path: `${process.env["SHOTS"]}/engagement.png` });
  await expect(kpi(page, "Companies")).toContainText("2 joined in this period");
  await expect(kpi(page, "Total employees")).toContainText("499");

  // Nobody from another company is there, and someone added stays there.
  await goTo(page, "People");
  await expect(page.getByText("Managing Red Gum Logistics. Switch company at the top.")).toBeVisible();
  await chooseCompany(page, /Acme Mining/);
  await expect(page.getByText("Managing Acme Mining. Switch company at the top.")).toBeVisible();
  await expect(main(page)).toContainText("0 active");
  await expect(main(page)).not.toContainText("Jordan Pike");
  await page.getByRole("button", { name: "Add a person" }).click();
  await page.getByLabel("First name").fill("Kim");
  await page.getByLabel("Last name").fill("Lee");
  await page.getByLabel("Work email").fill("kim.lee@acme.example");
  await page.getByRole("button", { name: "Send invitation", exact: true }).click();
  await expect(page.getByText("Showing all 1 people")).toBeVisible();
  await chooseCompany(page, /Red Gum/);
  await expect(page.getByText("Showing all 4 people")).toBeVisible();
  await expect(main(page)).not.toContainText("Kim Lee");
  await chooseCompany(page, /Acme Mining/);

  await goTo(page, "Companies");
  await expect(tiles.last()).toContainText("1 person, 0 active");
  await goTo(page, "Overview");
  await expect(engagement).toContainText("Acme Mining (groups too small to show)");

  // The company's own pages are empty too.
  await saved(page);
  await changeRole(page, "company");
  await open(page, "/company/documents");
  await expect(page.getByText("No documents yet.")).toBeVisible();
  await goTo(page, "Challenges");
  await expect(page.getByText("None yet. Choose New challenge to publish one.")).toBeVisible();
  await goTo(page, "Announcements");
  await expect(page.getByText("Nothing sent yet.")).toBeVisible();
  await goTo(page, "Reports");
  await expect(page.getByText("No data yet").first()).toBeVisible();
  await goTo(page, "Activity");
  await expect(page.getByRole("region", { name: "Actions" }).locator("tbody tr")).toHaveCount(2);
  await expect(main(page)).toContainText("Created company");
});

test("a company is renamed, suspended and reactivated", async ({ page }) => {
  await startSignedIn(page, "super");
  await open(page, "/platform/companies");
  await page.getByRole("button", { name: "Edit Red Gum Logistics" }).click();
  const tile = page.getByRole("list", { name: "Companies" }).getByRole("listitem").first();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("Pelican Bay Foods");
  await dialog.getByRole("button", { name: "Save company" }).click();
  await expect(page.getByRole("alert")).toContainText("A company with that name already exists");
  await dialog.getByLabel("Name").fill("Red Gum Freight");
  await dialog.getByLabel("Time zone").selectOption("Darwin");
  await dialog.getByRole("button", { name: "Save company" }).click();
  await expect(page.getByText("Company saved")).toBeVisible();
  await expect(tile).toContainText("Darwin time.");
  await expect(page.getByRole("button", { name: "Edit Red Gum Freight" })).toBeFocused();
  await page.getByRole("button", { name: "Suspend Red Gum Freight" }).click();
  await expect(page.getByText("Red Gum Freight suspended")).toBeVisible();
  await saved(page);
  await changeRole(page, "company");
  await open(page, "/company/people");
  await expect(page.getByText("Access is paused").first()).toBeVisible();
  await changeRole(page, "super");
  await open(page, "/platform/companies");
  await page.getByRole("button", { name: "Reactivate Red Gum Freight" }).click();
  await saved(page);
  await changeRole(page, "company");
  await open(page, "/company/people");
  await expect(main(page)).toContainText("Jordan Pike");
});

test("platform challenges and badges reach every company", async ({ page }) => {
  await startSignedIn(page, "super");
  await open(page, "/platform/challenges");
  await page.getByRole("button", { name: "New challenge" }).click();
  await page.getByLabel("Title").fill("January reset");
  await page.getByLabel("How it’s ranked").selectOption("company");
  await page.getByRole("button", { name: "Publish challenge" }).click();
  await expect(page.getByText("Challenge published")).toBeVisible();
  await page.getByRole("button", { name: "New badge" }).click();
  await page.getByRole("button", { name: "Add badge" }).click();
  await expect(page.getByRole("alert")).toContainText("Add a name and a number");
  await page.getByLabel("Name", { exact: true }).fill("Ten meals");
  await page.getByLabel("Earned for").selectOption("food");
  await page.getByRole("button", { name: "Add badge" }).click();
  await expect(page.getByText("Badge added")).toBeVisible();
  await expect(main(page)).toContainText("Log food on 10 wellness days");
  await page.getByRole("button", { name: "Hide Challenge finisher" }).click();
  await expect(page.getByRole("button", { name: "Show Challenge finisher" })).toBeVisible();
  await saved(page);
  await changeRole(page, "employee");
  await open(page, "/challenges");
  await expect(main(page)).toContainText("January reset");
  await expect(main(page)).toContainText("Ten meals");
  await expect(main(page)).not.toContainText("Challenge finisher");
});

test("documents and announcements go to everyone, and the audit log has every company", async ({ page }) => {
  await startSignedIn(page, "super");
  await open(page, "/platform/documents");
  await page.getByRole("button", { name: "Add a document" }).click();
  await expect(page.getByLabel("Title")).toBeVisible();
  await expect(page.getByLabel("Who can see it")).toHaveCount(0);
  await page.getByLabel("Title").fill("Hydration");
  await page.getByLabel("Text (optional)").fill("Drink water.");
  await page.getByRole("button", { name: "Add document" }).click();
  await expect(page.getByText("Document added")).toBeVisible();
  await goTo(page, "Announcements");
  await expect(page.getByText("Goes to every employee on WorkWell.")).toBeVisible();
  await page.getByLabel("Title").fill("Welcome");
  await page.getByLabel("Message").fill("Hello, everyone.");
  await page.getByRole("button", { name: "Send announcement" }).click();
  await expect(page.getByText(/^Sent to \d+ people$/)).toBeVisible();
  await goTo(page, "Audit log");
  const rows = page.getByRole("region", { name: "Actions" }).locator("tbody tr");
  await expect(rows).toHaveCount(3);
  await expect(rows.first()).toContainText("Sent announcement “Welcome”");
  await expect(rows.last()).toContainText("Red Gum Logistics");
  await saved(page);
  await changeRole(page, "employee");
  await open(page, "/documents");
  await expect(main(page)).toContainText("Hydration");
});

checkLayout("super", "/platform/overview", async (page) => {
  await expect(main(page)).toContainText("Up 28%");
});
checkLayout("super", "/platform/companies", async (page) => {
  await page.getByRole("button", { name: "Edit Red Gum Logistics" }).click();
});
for (const path of ["people", "challenges", "documents", "announcements", "audit"]) checkLayout("super", `/platform/${path}`);
