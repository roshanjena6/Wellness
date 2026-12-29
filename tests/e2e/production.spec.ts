import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize } from "node:path";
import { expect, test as base, type Page } from "@playwright/test";
import { logFood, main, saved, startSignedIn, title } from "./helpers";

const types: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};

/** Serves the production build. It can stop, and it can release a new version. */
class Host {
  private version = "";
  private server: Server | null = null;
  url = "";
  folder = "dist";
  async start(): Promise<void> {
    const server = createServer((request, response) => {
      const path = normalize(decodeURIComponent(new URL(request.url ?? "/", "http://host").pathname));
      const name = extname(path) ? path : "/index.html";
      let body: Buffer | string;
      try {
        body = readFileSync(join(this.folder, name));
      } catch {
        response.writeHead(404).end();
        return;
      }
      if (this.version && /index\.html$/.test(name))
        body = body.toString().replace("<html ", `<html data-version="${this.version}" `);
      if (this.version && /[\\/]sw\.js$/.test(name)) {
        const changed = body.toString().replace(/(url:"index\.html",revision:")[^"]+/, `$1${this.version}`);
        if (changed === body.toString()) throw new Error("The service worker doesn’t list index.html as expected");
        body = changed;
      }
      response.writeHead(200, { "content-type": types[extname(name)] ?? "text/plain", "cache-control": "no-cache" });
      response.end(body);
    });
    await new Promise<void>((done) => server.listen(Number(new URL(this.url || "http://x:0").port) || 0, done));
    this.server = server;
    this.url = `http://localhost:${(server.address() as AddressInfo).port}`;
  }
  async stop(): Promise<void> {
    const { server } = this;
    this.server = null;
    if (!server) return;
    server.closeAllConnections();
    await new Promise((done) => server.close(done));
  }
  release(version: string): void {
    this.version = version;
  }
}
const test = base.extend<{ host: Host }>({
  // Playwright needs this pattern, even when it is empty.
  // eslint-disable-next-line no-empty-pattern
  host: async ({}, use) => {
    const host = new Host();
    await host.start();
    await use(host);
    await host.stop();
  },
});

const visit = async (page: Page, address: string) => {
  await page.goto(address);
  await expect(title(page)).toBeVisible();
};
/** Waits until everything is saved for offline use. */
const cached = (page: Page) =>
  page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise((done) => {
        navigator.serviceWorker.addEventListener("controllerchange", done, { once: true });
      });
  });
const update = (page: Page) => page.getByRole("button", { name: "Update", exact: true });
const lookForUpdate = (page: Page) =>
  page.evaluate(async () => {
    await (await navigator.serviceWorker.getRegistration())?.update();
  });

test("the browser accepts the manifest and every icon", async ({ page, host, request }) => {
  await visit(page, host.url);
  const session = await page.context().newCDPSession(page);
  const { errors, data } = await session.send("Page.getAppManifest");
  expect(errors).toEqual([]);
  const manifest = JSON.parse(data ?? "{}") as Record<"icons" | "screenshots", { src: string; sizes: string }[]>;
  for (const { src, sizes } of [...manifest.icons, ...manifest.screenshots]) {
    const response = await request.get(new URL(src, `${host.url}/`).href);
    expect(response.ok(), src).toBe(true);
    const png = await response.body();
    expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, src).toBe(sizes);
  }
  await cached(page);
  const { installabilityErrors } = await session.send("Page.getInstallabilityErrors");
  // Tests run in a private window, which can't install anything.
  expect(installabilityErrors.filter(({ errorId }) => errorId !== "in-incognito")).toEqual([]);
});

test("opens every page, logs food and a workout, and keeps them with the server gone", async ({ page, host }) => {
  await startSignedIn(page);
  await visit(page, `${host.url}/today`);
  await cached(page);
  await host.stop();
  await expect(page.request.get(host.url)).rejects.toThrow();

  await page.reload();
  await expect(title(page)).toBeVisible();
  for (const path of ["/train/history", "/eat/plans", "/challenges", "/community", "/documents", "/you", "/account"]) {
    await visit(page, host.url + path);
    await expect(main(page).getByRole("heading").first()).toBeVisible();
    await expect(page.getByText("This page didn’t load")).toHaveCount(0);
  }
  const before = (await saved(page)).profiles["profile-a"];
  await visit(page, `${host.url}/eat/log`);
  await logFood(page);
  await expect.poll(async () => (await saved(page)).profiles["profile-a"]?.foodLog.length).toBe(
    (before?.foodLog.length ?? 0) + 1,
  );
  await visit(page, `${host.url}/train/program`);
  await main(page).getByRole("button", { name: /^Open / }).first().click();
  await page.getByRole("button", { name: "Log exercise" }).click();
  await expect.poll(async () => (await saved(page)).profiles["profile-a"]?.workoutLog.length).toBe(
    (before?.workoutLog.length ?? 0) + 1,
  );
  // The scanner's code was saved in the background, though nobody has opened it.
  const scanner = await page.evaluate(async () => {
    const names = await caches.keys();
    const keys = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));
    return Promise.all(
      keys
        .flat()
        .filter(({ url }) => url.includes(".js"))
        .map(async (request) => (await (await caches.match(request))?.text())?.includes("NotFoundException") ?? false),
    );
  });
  expect(scanner).toContain(true);
  await page.close();
  const again = await page.context().newPage();
  await visit(again, `${host.url}/today`);
  expect((await saved(again)).profiles["profile-a"]?.foodLog).toHaveLength((before?.foodLog.length ?? 0) + 1);
});

test("a new version waits for Update, and keeps the data", async ({ page, host }) => {
  await startSignedIn(page);
  await visit(page, `${host.url}/eat/log`);
  await cached(page);
  await logFood(page);
  const before = await saved(page);
  await expect(update(page)).toHaveCount(0);

  host.release("two");
  await lookForUpdate(page);
  await expect(page.getByText("A new version is ready")).toBeVisible();
  await page.getByRole("button", { name: "Later", exact: true }).click();
  await expect(update(page)).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveAttribute("data-version");

  await page.reload();
  await update(page).click();
  await expect(page.locator("html")).toHaveAttribute("data-version", "two");
  await expect(title(page)).toBeVisible();
  expect((await saved(page)).profiles).toEqual(before.profiles);
  await expect(update(page)).toHaveCount(0);
});

test("updating in one tab never reloads another", async ({ page, host }) => {
  await startSignedIn(page);
  await visit(page, `${host.url}/today`);
  await cached(page);
  const other = await page.context().newPage();
  await visit(other, `${host.url}/account`);
  await other.getByLabel("Current password").fill("half typed");
  host.release("two");
  await lookForUpdate(page);
  await update(page).click();
  await expect(page.locator("html")).toHaveAttribute("data-version", "two");
  await expect(update(other)).toBeVisible();
  await expect(other.getByLabel("Current password")).toHaveValue("half typed");
  await update(other).click();
  await expect(other.locator("html")).toHaveAttribute("data-version", "two");
});

test("without demo features, the demo controls, accounts, inbox and notes are gone", async ({ page, host }, info) => {
  test.setTimeout(150_000);
  host.folder = info.outputPath("dist");
  execFileSync(process.execPath, ["node_modules/vite/bin/vite.js", "build", "--outDir", host.folder], {
    env: { ...process.env, VITE_SHOW_DEMO: "false" },
    stdio: "ignore",
  });
  await visit(page, `${host.url}/login`);
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeVisible();
  await expect(page.getByText(/demo|Shift2026/i)).toHaveCount(0);
  for (const path of ["/demo/inbox", "/demo/whats-real"]) {
    await visit(page, `${host.url}${path}`);
    await expect(title(page)).toHaveAccessibleName("Page not found");
  }
  await startSignedIn(page);
  for (const path of ["/today", "/eat/log", "/account", "/challenges"]) {
    await visit(page, `${host.url}${path}`);
    await expect(main(page).locator(":scope > * > *").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Demo|\+6 hours|Prototype note/ })).toHaveCount(0);
  }
});
