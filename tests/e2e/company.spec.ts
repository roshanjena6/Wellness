import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { changeRole, chartData, main, open, personIn, saved, startSignedIn, startWith, title } from "./helpers";

const admin = (page: Page, personId = "rev", companyId = "a") => startSignedIn(page, "company", personId, companyId);
const downloaded = async (page: Page, button: string) => {
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: button }).click();
  const file = await download;
  return { name: file.suggestedFilename(), text: readFileSync(await file.path(), "utf8") };
};

test("the sample CSV shows problems first, imports the good rows, and they can be found", async ({ page }) => {
  await admin(page);
  await open(page, "/company/people");
  await expect(page.getByText("3 active")).toBeVisible();
  await page.getByRole("button", { name: "Check rows" }).click();
  await expect(page.getByRole("alert")).toContainText("The first row needs first_name, last_name and email");
  await page.getByRole("button", { name: "Use sample data" }).click();
  await expect(page.getByRole("heading", { name: "Ready to import" })).toBeFocused();
  const rows = page.getByRole("region", { name: "Rows to import" }).locator("tbody tr");
  await expect(rows).toHaveCount(6);
  await expect(rows.nth(0)).toContainText("Email isn’t valid");
  await expect(rows.nth(1)).toContainText("Repeated in this file");
  await expect(rows.nth(2)).toContainText("Name is missing");
  await expect(rows.nth(3)).toContainText("Ready");
  await page.getByRole("button", { name: "Import 3 people" }).click();
  await expect(page.getByText("3 imported, 3 skipped")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ready to import" })).toHaveCount(0);
  await expect(page.getByText("Showing all 7 people")).toBeVisible();

  await page.getByLabel("Search").fill("silva, jr");
  await expect(page.getByRole("region", { name: "Everyone" }).locator("tbody tr")).toHaveCount(1);
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page.getByText("Showing all 7 people")).toBeVisible();
  await page.getByRole("link", { name: "Activity" }).click();
  await expect(main(page)).toContainText("Imported 3 employees, skipped 3");
});

test("500 rows import from a file and stay quick to search", async ({ page }) => {
  await admin(page);
  await open(page, "/company/people");
  const lines = Array.from({ length: 500 }, (_, index) => `First${index},Last,p${index}@redgum.example,Warehouse,Crew ${index % 4}`);
  const file = (text: string) => ({ name: "people.csv", mimeType: "text/csv", buffer: Buffer.from(text) });
  const heading = "first_name,last_name,email,department,team";
  await page.getByLabel("Choose a CSV file").setInputFiles(file([heading, ...lines, "One,Over,over@redgum.example,,"].join("\n")));
  await expect(page.getByRole("alert")).toContainText("Import up to 500 rows at a time");
  await page.getByLabel("Choose a CSV file").setInputFiles(file(`\uFEFF${[heading, ...lines].join("\r\n")}`));
  await expect(page.getByText("Showing 40 of 500 rows, problems first.")).toBeVisible();
  await page.getByRole("button", { name: "Import 500 people" }).click();
  await expect(page.getByText("500 imported, 0 skipped. The first 20 invitations are in the demo inbox.")).toBeVisible();
  await expect(page.getByText("Showing 1 to 20 of 504 people")).toBeVisible();
  const start = Date.now();
  await page.getByLabel("Search").fill("first499");
  await expect(page.getByText("Showing all 1 people")).toBeVisible();
  expect(Date.now() - start).toBeLessThan(1500);
  await page.getByLabel("Search").fill("");
  await page.getByRole("button", { name: "Page 26" }).click();
  await expect(page.getByRole("region", { name: "Everyone" }).locator("tbody tr")).toHaveCount(4);
  const data = await saved(page);
  expect(data.people).toHaveLength(510);
  await page.getByRole("link", { name: "Groups" }).click();
  await expect(main(page)).toContainText("Crew 3");
});

test("adding, editing, exporting, and the rules about your own account", async ({ page }) => {
  await admin(page, "amara");
  await open(page, "/company/people");
  await page.getByRole("button", { name: "Add a person" }).click();
  await page.getByLabel("First name").fill("=Kim");
  await page.getByLabel("Last name").fill("Lee");
  await page.getByLabel("Work email").fill("jordan.pike@REDGUM.example");
  await page.getByRole("button", { name: "Send invitation", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Someone already uses that email");
  await expect(page.getByLabel("Work email")).toBeFocused();
  await expect(page.getByLabel("First name")).toHaveValue("=Kim");
  await page.getByLabel("Work email").fill("kim.lee@redgum.example");
  await page.getByLabel("Department").selectOption("Linehaul");
  await page.getByRole("button", { name: "Send invitation", exact: true }).click();
  await expect(page.getByText("Invitation sent to the demo inbox")).toBeVisible();
  await expect(page.getByText("2 invited")).toBeVisible();

  await page.getByRole("button", { name: "Edit Amara Osei" }).click();
  await page.getByRole("switch", { name: "Company admin" }).click();
  await page.getByRole("button", { name: "Save person" }).click();
  await expect(page.getByRole("alert")).toContainText("You can’t remove your own admin role");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Edit Jordan Pike" }).click();
  await page.getByLabel("Employee ID").fill("E-77");
  await page.getByRole("button", { name: "Save person" }).click();
  await expect(page.getByText("Person saved")).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit Jordan Pike" })).toBeFocused();
  await page.getByRole("button", { name: "Deactivate Amara Osei" }).click();
  // The earlier message may still be fading out.
  await expect(page.getByRole("alert").last()).toContainText("You can’t deactivate yourself");

  const { name, text } = await downloaded(page, "Export CSV");
  expect(name).toBe("workwell-people.csv");
  expect(text.startsWith("\uFEFFfirst_name,")).toBe(true);
  expect(text).toContain("Jordan,Pike,jordan.pike@redgum.example,Warehouse,E-77,,employee,Active");
  expect(text).toContain("'=Kim,Lee");
  await page.getByLabel("Status").selectOption("Deactivated");
  await expect(page.getByText("No one matches. Change the search, or add a person.")).toBeVisible();
});

test("a deactivated person is signed out at once, and can’t sign back in", async ({ page, browser }) => {
  await admin(page, "amara");
  await open(page, "/company/people");
  await page.getByRole("button", { name: "Deactivate Jordan Pike" }).click();
  await expect(page.getByText("Jordan can no longer sign in")).toBeVisible();
  const data = JSON.stringify(await saved(page));

  const context = await browser.newContext({ baseURL: new URL(page.url()).origin });
  const theirs = await context.newPage();
  await startSignedIn(theirs, "employee", "jordan");
  await open(theirs, "/today");
  // The admin's change arrives the way it does from another tab.
  const other = await context.newPage();
  await other.goto("/manifest.webmanifest");
  await other.evaluate((text) => {
    localStorage.setItem("workwell:data", text);
  }, data);
  await expect(theirs).toHaveURL("/login");
  await expect(theirs.getByRole("alert")).toContainText("Your account has been deactivated. Contact your company admin.");
  await theirs.getByLabel("Work email").fill("jordan.pike@redgum.example");
  await theirs.getByLabel("Password", { exact: true }).fill("Shift2026!");
  await theirs.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(theirs.getByRole("alert")).toContainText("Your account has been deactivated");
  await context.close();
});

test("an invitation can be resent and accepted, and the old link stops working", async ({ page }) => {
  await admin(page);
  await open(page, "/company/people");
  const resend = page.getByRole("button", { name: "Resend invitation to Luca Ferraro" });
  await resend.click();
  await expect(page.getByText("Invitation sent to the demo inbox")).toBeVisible();
  await resend.click();
  const data = await saved(page);
  expect(data.demoInbox.filter((email) => email.action?.personId === "luca" && !email.action.used)).toHaveLength(1);
  await open(page, `/set-password/${data.demoInbox[1]?.id ?? ""}`);
  await expect(main(page)).toContainText("Each link works once.");
});

test("groups can be added, renamed and deleted, and people move with the name", async ({ page }) => {
  await admin(page);
  await open(page, "/company/groups");
  await page.getByRole("button", { name: "Add a team" }).click();
  await page.getByRole("button", { name: "Add team" }).click();
  await expect(page.getByRole("alert")).toContainText("Enter a name");
  await page.getByLabel("New team").fill("warehouse");
  await page.getByRole("button", { name: "Add team" }).click();
  await expect(page.getByRole("alert").last()).toContainText("That name is already used");
  await page.getByLabel("New team").fill("Night crew");
  await page.getByLabel("New team").press("Enter");
  await expect(page.getByText("Night crew added")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Add a team" })).toBeFocused();
  await expect(page.getByRole("button", { name: "Delete Warehouse" })).toHaveCount(0);
  await page.getByRole("button", { name: "Rename Warehouse" }).click();
  await page.getByLabel("New name").fill("Depot");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByText("Renamed", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Departments" })).toBeFocused();
  await page.getByRole("button", { name: "Delete Night crew" }).click();
  await expect(page.getByText("Night crew deleted")).toBeVisible();
  await expect(page.getByText("None yet.")).toBeVisible();
  await page.getByRole("link", { name: "People" }).click();
  await expect(page.getByRole("row", { name: /Jordan Pike/ })).toContainText("Depot");
  await page.getByRole("link", { name: "Reports" }).click();
  await expect(main(page).getByText("Depot", { exact: true }).first()).toBeVisible();
});

test("reports hide small groups everywhere, and follow the period and minimum", async ({ page }) => {
  await admin(page);
  // It shows for half a second, so start looking before the page opens.
  const loading = page.getByText("Loading").first().waitFor();
  await open(page, "/company/reports");
  await loading;
  await expect(main(page)).toContainText("Jul 2026 to Dec 2026, in Brisbane time.");
  const donut = page.getByRole("region", { name: "Account activation", exact: true });
  await expect(donut).toContainText("172");
  await expect(main(page)).toContainText("Up 11 points on the previous 6 months");
  await expect(main(page)).toContainText("Dec 2026 to date. 1 department is hidden for having fewer than 10 people.");
  expect(await main(page).innerHTML()).not.toContain("Safety");

  await page.getByLabel("Smallest group").selectOption("25");
  await expect(main(page)).toContainText("2 departments are hidden for having fewer than 25 people.");
  await expect(donut).toContainText("150");
  expect(await main(page).innerHTML()).not.toContain("Maintenance");
  const { name, text } = await downloaded(page, "Export report as CSV");
  expect(name).toBe("workwell-report.csv");
  expect(text).toContain("Dec 2026,150,");
  expect(text).toContain("Maintenance,Hidden: small group");
  expect(text).toContain("Safety,Hidden: small group");

  await page.getByRole("button", { name: "12 months" }).click();
  await expect(main(page)).toContainText("Jan 2026 to Dec 2026");
  await expect(main(page)).toContainText("No full earlier period to compare");
  await page.reload();
  await expect(page.getByLabel("Smallest group")).toHaveValue("25");
  await page.getByRole("link", { name: "Activity" }).click();
  await expect(main(page)).toContainText("Set smallest report group to 25");
  await expect(main(page)).toContainText("Exported a report");
});

test("a new company’s reports say why they are hidden, and appear once a group is large enough", async ({ page }) => {
  await startSignedIn(page, "company", "rev", "new");
  await startWith(page, (data) => {
    const [company] = data.companies;
    if (!company) throw new Error("No companies");
    data.companies.push({
      ...company,
      id: "new",
      name: "Acme",
      joinedMonth: "2026-12",
      sampleDepartments: [],
      extraDepartments: ["Depot"],
      teams: [],
      sampleProfileId: null,
    });
    for (let index = 0; index < 6; index++)
      data.people.push({
        ...personIn(data, "jordan"),
        id: `new-${index}`,
        email: `new-${index}@acme.example`,
        companyId: "new",
        department: "Depot",
        team: "",
        addedInApp: true,
        profileId: index ? null : "new-profile",
      });
    const sample = data.profiles["profile-a"];
    if (sample) data.profiles["new-profile"] = { ...sample, id: "new-profile" };
  });
  await open(page, "/company/reports");
  const why = page.getByRole("heading", { name: "Your departments are too small to report on" });
  await expect(why).toBeVisible();
  await expect(page.getByText("This fills in once a department has at least 10 people.").first()).toBeVisible();
  if (process.env["SHOTS"]) await page.screenshot({ path: `${process.env["SHOTS"]}/hidden-reports.png` });
  await page.getByLabel("Smallest group").selectOption("5 people");
  await expect(why).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Active people", exact: true })).not.toContainText("Hidden");
  await expect(main(page)).toContainText("Every department is large enough to show.");
});

test("reports show loading, empty and error states, and Try again works", async ({ page }) => {
  await admin(page);
  await open(page, "/company/reports");
  await chartData(page, /No data yet/);
  await expect(page.getByText("Reports appear once your people start using WorkWell.")).toBeVisible();
  await expect(page.getByText("No data yet").first()).toBeVisible();
  await chartData(page, /Request fails/);
  await expect(page.getByText("Didn’t load").first()).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).first().click();
  await expect(main(page)).toContainText("Up 11 points");
});

test("a company challenge reaches its employees, and can be edited, hidden and deleted", async ({ page }) => {
  await admin(page);
  await open(page, "/company/challenges");
  await expect(page.getByText("None yet. Choose New challenge to publish one.")).toBeVisible();
  await page.getByRole("button", { name: "New challenge" }).click();
  await expect(page.getByLabel("How it’s ranked").getByRole("option")).toHaveText([
    "Each person",
    "Department totals",
    "Personal goal, private",
  ]);
  await expect(page.getByLabel("Starts")).toHaveValue("2026-12-29");
  await page.getByRole("button", { name: "Publish challenge" }).click();
  await expect(page.getByRole("alert")).toContainText("Add a title");
  await page.getByLabel("Title").fill("Stretch week");
  await page.getByLabel("How it’s ranked").selectOption("goal");
  await page.getByLabel("Days to reach").fill("40");
  await page.getByRole("button", { name: "Publish challenge" }).click();
  await expect(page.getByRole("alert").last()).toContainText("The goal can’t be more days than the challenge runs");
  await expect(page.getByLabel("Title")).toHaveValue("Stretch week");
  await page.getByLabel("Days to reach").fill("4");
  await page.getByRole("button", { name: "Publish challenge" }).click();
  await expect(page.getByText("Challenge published")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(main(page)).toContainText("29 Dec 2026 to 25 Jan 2027. 0 accounts have joined.");

  await page.getByRole("button", { name: "Edit Stretch week" }).click();
  await expect(page.getByLabel("Title")).toBeFocused();
  await page.getByLabel("Title").fill("Stretch month");
  await page.getByRole("button", { name: "Save challenge" }).click();
  await expect(page.getByText("Challenge saved")).toBeVisible();
  const { notifications } = await saved(page);
  expect(notifications["profile-a"]?.filter((item) => item.title.startsWith("New challenge"))).toHaveLength(1);

  await changeRole(page, "employee");
  await open(page, "/challenges");
  await page.getByRole("button", { name: "Join challenge: Stretch month" }).click();
  await page.waitForTimeout(500);
  await changeRole(page, "company");
  await open(page, "/company/challenges");
  await expect(main(page)).toContainText("1 account has joined.");
  await page.getByRole("button", { name: "Hide Stretch month" }).click();
  await expect(main(page).getByText("Hidden", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Delete Stretch month" }).click();
  await expect(page.getByText("None yet. Choose New challenge to publish one.")).toBeVisible();
});

test("a document with a file reaches only its department, and can be edited and removed", async ({ page }) => {
  await admin(page);
  await open(page, "/company/documents");
  await page.getByRole("button", { name: "Add a document" }).click();
  const add = page.getByRole("button", { name: "Add document" });
  await page.getByLabel("Title").fill("Forklift notes");
  await add.click();
  await expect(page.getByRole("alert")).toContainText("Add a file, a link or some text");
  await page.getByLabel("Link (optional)").fill("http://example.com");
  await add.click();
  await expect(page.getByRole("alert").last()).toContainText("Links need to start with https://");
  await page.getByLabel("Link (optional)").fill("");
  await page.getByLabel("File", { exact: true }).setInputFiles({ name: "run.exe", mimeType: "application/x-msdownload", buffer: Buffer.from("x") });
  await add.click();
  await expect(page.getByRole("alert").last()).toContainText("Choose a PDF, image, text, Word or Excel file");
  await page.getByLabel("File", { exact: true }).setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("Sound the horn") });
  await page.getByLabel("Who can see it").selectOption("Warehouse");
  await add.click();
  await expect(page.getByText("Document added")).toBeVisible();
  await expect(main(page)).toContainText("Company resource, notes.txt. Warehouse only. Opened 0 times.");
  await page.waitForTimeout(500);

  await changeRole(page, "employee");
  await open(page, "/documents");
  await page.getByRole("button", { name: "Open Forklift notes" }).click();
  expect((await downloaded(page, "Download file")).text).toBe("Sound the horn");
  await page.waitForTimeout(500);

  await changeRole(page, "company");
  await open(page, "/company/documents");
  await expect(main(page)).toContainText("Opened 1 time.");
  await page.getByRole("button", { name: "Edit Forklift notes" }).click();
  await expect(page.getByLabel("Who can see it")).toHaveValue("Warehouse");
  await page.getByLabel("Who can see it").selectOption("Linehaul");
  await page.getByRole("button", { name: "Save document" }).click();
  await expect(main(page)).toContainText("notes.txt. Linehaul only. Opened 1 time.");
  await page.waitForTimeout(500);
  await changeRole(page, "employee");
  await open(page, "/documents");
  await expect(main(page)).not.toContainText("Forklift notes");
  await changeRole(page, "company");
  await open(page, "/company/documents");
  await page.getByRole("button", { name: "Remove Forklift notes" }).click();
  await expect(page.getByText("Document removed")).toBeVisible();
  await expect(main(page)).not.toContainText("Forklift notes");
});

test("an announcement reaches the employees of this company", async ({ page }) => {
  await admin(page);
  await open(page, "/company/announcements");
  await expect(page.getByText("Goes to every employee at Red Gum Logistics.")).toBeVisible();
  await page.getByLabel("Title").fill("Water station moved");
  await page.getByRole("button", { name: "Send announcement" }).click();
  await expect(page.getByRole("alert")).toContainText("Add a title and a message");
  await expect(page.getByLabel("Message", { exact: true })).toBeFocused();
  await page.getByLabel("Message", { exact: true }).fill("It’s now beside dock 4.");
  await page.getByRole("button", { name: "Send announcement" }).click();
  await expect(page.getByText("Sent to 2 people")).toBeVisible();
  await expect(main(page)).toContainText("Tuesday 29 Dec, to 2 people");
  await page.waitForTimeout(500);
  await changeRole(page, "employee");
  await open(page, "/notifications");
  await expect(main(page)).toContainText("Water station moved");
});

test("branding previews, refuses mistakes, and changes the menu only when saved", async ({ page }) => {
  await admin(page);
  await open(page, "/company/branding");
  const menu = page.getByRole("complementary", { name: "Menu" });
  const preview = page.getByRole("group", { name: "Preview" });
  await page.getByLabel("Display name").fill("Red Gum Freight");
  await page.getByRole("button", { name: "Try a wide logo" }).click();
  await page.getByLabel("Main colour", { exact: true }).fill("#fff");
  await expect(preview).toContainText("Red Gum Freight");
  await expect(preview.locator("img")).toBeVisible();
  await expect(preview.getByText("Log food")).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(preview.getByText("Log food")).toHaveCSS("color", "rgb(0, 0, 0)");
  await expect(menu).toContainText("Red Gum Logistics");
  await expect(menu.locator("img")).toHaveCount(0);

  await page.getByLabel("Main colour", { exact: true }).fill("green");
  await page.getByRole("button", { name: "Save branding" }).click();
  await expect(page.getByRole("alert")).toContainText("Enter a valid HEX colour, such as #2C7965");
  await expect(page.getByLabel("Main colour", { exact: true })).toBeFocused();
  await page.getByLabel("Main colour", { exact: true }).fill("#1F5F7A");
  await page.getByLabel("Logo", { exact: true }).setInputFiles({ name: "a.gif", mimeType: "image/gif", buffer: Buffer.from("GIF") });
  await expect(page.getByRole("alert").last()).toContainText("Choose a PNG, JPG, WebP or SVG file");
  await page.getByLabel("Logo", { exact: true }).setInputFiles({ name: "a.png", mimeType: "image/png", buffer: Buffer.from("no") });
  await expect(page.getByRole("alert").last()).toContainText("That image couldn’t be read. Try another file.");
  await page.getByRole("button", { name: "Save branding" }).click();
  await expect(page.getByText("Branding saved")).toBeVisible();
  await expect(menu).toContainText("Red Gum Freight");
  await expect(menu.locator("img")).toBeVisible();
  await page.waitForTimeout(500);
  await page.reload();
  await expect(menu).toContainText("Red Gum Freight");
  await page.getByRole("button", { name: "Remove logo" }).click();
  await page.getByRole("button", { name: "Save branding" }).click();
  await expect(menu.locator("img")).toHaveCount(0);
});

test("a big picture is made smaller, and a file over 300 KB is refused", async ({ page }) => {
  await admin(page);
  await open(page, "/company/branding");
  const picture = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 300;
    const paint = canvas.getContext("2d");
    // Noise doesn't compress, so the file is a realistic size.
    for (let x = 0; x < 900; x += 6)
      for (let y = 0; y < 300; y += 6) {
        if (paint) paint.fillStyle = `hsl(${(x * y * 7) % 360} 60% 50%)`;
        paint?.fillRect(x, y, 6, 6);
      }
    return canvas.toDataURL("image/jpeg", 0.8).split(",")[1] ?? "";
  });
  const input = page.getByLabel("Logo", { exact: true });
  await input.setInputFiles({ name: "big.png", mimeType: "image/png", buffer: Buffer.alloc(300_001) });
  await expect(page.getByRole("alert")).toContainText("That file is over 300 KB. Choose a smaller one.");
  await input.setInputFiles({ name: "logo.jpg", mimeType: "image/jpeg", buffer: Buffer.from(picture, "base64") });
  await expect(page.getByRole("group", { name: "Preview" }).locator("img")).toBeVisible();
  await page.getByRole("button", { name: "Save branding" }).click();
  await expect(page.getByText("Branding saved")).toBeVisible();
  const logo = (await saved(page)).companies[0]?.logo;
  expect(logo?.aspectRatio).toBeCloseTo(3);
  expect(logo?.dataUrl).toContain("data:image/webp");
});

test("changing company starts the page afresh, with only that company’s records", async ({ page }) => {
  await admin(page);
  await open(page, "/company/people");
  await page.getByLabel("Search").fill("jordan");
  await page.getByRole("button", { name: /^Company: / }).click();
  await page.getByRole("option", { name: /Harbourline Health/ }).click();
  await expect(page.getByLabel("Search")).toHaveValue("");
  await expect(main(page)).toContainText("Tess Nguyen");
  await expect(main(page)).not.toContainText("Jordan Pike");
  await page.getByRole("link", { name: "Activity" }).click();
  await expect(page.getByText("No actions recorded yet.")).toBeVisible();
});

test("an employee can’t open the admin pages", async ({ page }) => {
  await startSignedIn(page, "employee", "jordan");
  await open(page, "/company/people");
  await expect(page).toHaveURL("/today");
});

const paths = ["people", "groups", "reports", "challenges", "documents", "announcements", "branding", "activity"].map(
  (name) => `/company/${name}`,
);
async function eachPage(page: Page, check: (path: string) => Promise<void>) {
  await admin(page);
  await startWith(page, (data) => {
    personIn(data, "jordan").team = "A team with a rather long name";
    const challenge = data.challenges[0];
    if (challenge) data.challenges.push({ ...challenge, id: "own", scope: "a", title: "Depot steps" });
    data.announcements.push({ id: "n", title: "Hello", body: "Welcome", sentAt: "2026-12-28T00:00:00.000Z", scope: "a", recipients: 1 });
  });
  for (const path of paths) {
    await open(page, path);
    await expect(title(page)).not.toHaveText("");
    if (path === "/company/people") {
      await page.getByRole("button", { name: "Use sample data" }).click();
      await page.getByRole("button", { name: "Edit Jordan Pike" }).click();
      await expect(page.getByRole("dialog", { name: "Edit Jordan Pike" })).toBeVisible();
    }
    if (path === "/company/groups") await page.getByRole("button", { name: "Rename Warehouse" }).click();
    if (path === "/company/challenges") await page.getByRole("button", { name: "New challenge" }).click();
    if (path === "/company/documents") await page.getByRole("button", { name: "Add a document" }).click();
    if (path === "/company/reports") await expect(main(page)).toContainText("Up 11 points");
    await check(path);
  }
}

for (const width of [360, 390, 768, 1024])
  test(`the company admin pages never scroll sideways at ${width}px`, async ({ page }) => {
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
    test(`the company admin pages pass accessibility checks in ${colorScheme} at ${width}px`, async ({ page }) => {
      test.slow(); // Eight pages.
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
