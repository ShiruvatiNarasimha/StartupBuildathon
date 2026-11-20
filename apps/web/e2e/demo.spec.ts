import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PAGES = [
  "/demo",
  "/demo/live",
  "/demo/funnel",
  "/demo/accounts",
  "/demo/accounts/acct_3e71",
  "/demo/lab",
  "/demo/lab/412",
  "/demo/failures",
  "/demo/failures/403-on-first-send",
  "/demo/fixes",
  "/demo/fixes/214",
  "/demo/benchmark",
  "/demo/sources",
];

async function open(page: Page, path: string, width = 1440, height = 900) {
  await page.setViewportSize({ width, height });
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
}

const sidebar = (page: Page) => page.getByRole("navigation", { name: "Workspace" });

test("every demo page renders one h1 and logs no console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (msg) => msg.type() === "error" && errors.push(`${page.url()}: ${msg.text()}`));
  page.on("pageerror", (err) => errors.push(`${page.url()}: ${err.message}`));
  for (const path of PAGES) {
    await open(page, path);
    // The live stream is a log, not a document: its title is the breadcrumb.
    if (path !== "/demo/live") await expect(page.locator("main h1"), path).toHaveCount(1);
  }
  expect(errors).toEqual([]);
});

for (const path of ["/demo", "/demo/live?status=403", "/demo/failures/403-on-first-send", "/demo/fixes/214", "/demo/lab/412", "/demo/accounts/acct_3e71"]) {
  test(`${path} has no axe violations`, async ({ page }) => {
    await open(page, path);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  });
}

for (const width of [390, 1440]) {
  test(`no horizontal page scroll in the demo at ${width}`, async ({ page }) => {
    for (const path of ["/demo", "/demo/live", "/demo/lab/412"]) {
      await open(page, path, width);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
}

test("the landing page opens the demo", async ({ page }) => {
  await open(page, "/");
  await page.getByRole("link", { name: "Explore the demo" }).click();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.locator("main h1")).toHaveText("Overview");
});

test("the live stream keeps receiving requests", async ({ page }) => {
  await open(page, "/demo/live");
  const rows = page.getByRole("list", { name: "Live stream" }).locator("li");
  const before = await rows.count();
  await expect.poll(() => rows.count(), { timeout: 15_000 }).toBeGreaterThan(before);
});

test("the command menu finds an account by name", async ({ page }) => {
  await open(page, "/demo");
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill("receipt-mailer");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/demo\/accounts\/acct_3e71$/);
  await expect(page.locator("main h1")).toHaveText("receipt-mailer");
});

test("one failure, end to end: 403 → cause → fix → merge → lab proves 90%", async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, "/demo/live?status=403");
  const guide = page.getByRole("region", { name: "Follow one failure" });

  // 1. A 403 in the live stream, with its cluster attached.
  await page.locator("[data-req]").first().click();
  await expect(page.getByText('{"error":"Forbidden"}').first()).toBeVisible();
  await expect(guide).toContainText("1 of 4");

  // 2. The cluster: what it is and what it costs.
  await page.getByRole("link", { name: /403 on first send/ }).first().click();
  await expect(page).toHaveURL(/\/demo\/failures\/403-on-first-send$/);
  await expect(page.getByText("$3,080").first()).toBeVisible();
  await expect(guide).toContainText("2 of 4");

  // 3. The fix and its proof.
  await page.getByRole("link", { name: "Open #214" }).click();
  await expect(page).toHaveURL(/\/demo\/fixes\/214$/);
  await expect(page.getByText("36 of 40 passed")).toBeVisible();
  await expect(guide).toContainText("3 of 4");
  await expect(sidebar(page).getByRole("link", { name: /Failures/ })).toContainText("3");

  // 4. Merge, and the workspace moves on.
  await page.getByRole("button", { name: "Merge pull request" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Merge" }).click();
  await expect(page.getByText("Merged", { exact: true }).first()).toBeVisible();
  await expect(sidebar(page).getByRole("link", { name: /Failures/ })).toContainText("2");
  // Agents stuck on the 403 retry within seconds of the deploy, and recover.
  await expect(page.getByText(/recovered from the 403/)).toBeVisible({ timeout: 30_000 });

  // 5. The lab measures main.
  await page.getByRole("button", { name: "Run the lab on main" }).click();
  await expect(page).toHaveURL(/\/demo\/lab\/413/);
  await expect(page.getByText("90%").first()).toBeVisible({ timeout: 30_000 });
  await expect(guide).toContainText("You followed a 403");
});

test("unknown demo paths stay inside the app", async ({ page }) => {
  const response = await page.goto("/demo/not-a-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("This page isn't part of the demo.")).toBeVisible();
  await expect(sidebar(page)).toBeVisible();
});
