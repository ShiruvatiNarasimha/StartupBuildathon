import { test, type Page } from "@playwright/test";

const OUT = "screenshots/redesign";

async function open(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
}

async function visit(page: Page, selector: string, settle = 1800) {
  const target = await page.locator(selector).first().evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  for (let y = 0; y < target; y += 450) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await page.waitForTimeout(60);
  }
  await page.locator(selector).first().evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(settle);
}

test("@screenshot motion states", async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);

  // Hero after a few live rows.
  await page.waitForTimeout(4200);
  await page.screenshot({ path: `${OUT}/hero-live.png` });

  // The problem trace after it has played.
  await visit(page, "#problem ol", 2600);
  await page.screenshot({ path: `${OUT}/problem-trace.png` });

  // The funnel filtered to the agent that fails most.
  await visit(page, "figure[aria-label*='agent funnel']");
  await page.getByRole("radiogroup", { name: "Filter by agent" }).getByRole("radio", { name: "cursor" }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/funnel-cursor.png` });

  // The lab run after its sweep.
  await visit(page, "figure[aria-label*='lab run']", 2400);
  await page.screenshot({ path: `${OUT}/lab-run.png` });

  // Report after switching to Databases.
  await visit(page, "#report [role='tablist']");
  await page.getByRole("tab", { name: "Databases" }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/report-databases.png` });
});
