import { expect, test, type Page } from "@playwright/test";

const firstRowTime = (page: Page) => page.locator("#hero ol > li").first().locator("span").first().innerText();

async function open(page: Page, width = 1440, height = 900) {
  await page.setViewportSize({ width, height });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
}

/** Scrolls the way a visitor does, so deferred sections hydrate and arm before they arrive. */
async function scrollTo(page: Page, selector: string) {
  const target = await page.locator(selector).first().evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  for (let y = 0; y < target; y += 450) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await page.waitForTimeout(60);
  }
  await page.locator(selector).first().evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
}

/** Opacity of the nearest story element around the given text. */
const storyOpacity = (page: Page, text: string) =>
  page
    .getByText(text, { exact: true })
    .first()
    .evaluate((el) => Number(getComputedStyle(el.closest("[data-story]") ?? el).opacity));

test("hero stream adds rows while visible", async ({ page }) => {
  await open(page);
  // The stream sits just under the fold at 1440×900 and pauses off screen. It hydrates on idle,
  // which swaps in new nodes: a scroll on the stale server node does nothing, so retry until it runs.
  await expect(async () => {
    await page.locator("#hero ol").evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await expect(page.locator("#hero [data-running]:has(ol)")).toBeAttached({ timeout: 1000 });
  }).toPass({ timeout: 6000 });
  const before = (await firstRowTime(page)).slice(0, 8);
  await expect.poll(async () => (await firstRowTime(page)).slice(0, 8), { timeout: 6000 }).not.toBe(before);
  // Six rows on view; one more may be sliding out under the clip, hidden from assistive tech.
  await expect(page.locator("#hero ol > li:not([aria-hidden])")).toHaveCount(6);
});

test("hero stream is static under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const before = await firstRowTime(page);
  await page.waitForTimeout(3000);
  expect(await firstRowTime(page)).toBe(before);
});

test("problem: the trace plays once and lands on '1 customer lost'", async ({ page }) => {
  await open(page);
  await scrollTo(page, "#problem ol");
  await expect.poll(() => storyOpacity(page, "1 customer lost"), { timeout: 6000 }).toBeGreaterThan(0.95);
  // The click-based dashboard never notices.
  await expect(page.getByText("Healthy", { exact: true })).toBeVisible();
});

test("funnel: filtering by agent shows where that agent drops", async ({ page }) => {
  await open(page);
  await scrollTo(page, "#how");
  const funnel = page.getByRole("figure", { name: /agent funnel/i });
  await funnel.scrollIntoViewIfNeeded();
  await expect(funnel).toContainText("43% of keys reach a working call");
  await page.getByRole("radiogroup", { name: "Filter by agent" }).getByRole("radio", { name: "cursor" }).click();
  await expect(funnel).toContainText("27% of keys reach a working call", { timeout: 4000 });
  await expect(funnel).toContainText("$4.6k");
});

test("lab: the run sweeps in and every cell ends visible", async ({ page }) => {
  await open(page);
  await scrollTo(page, "#how");
  const run = page.getByRole("figure", { name: /lab run/i });
  await run.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect
    .poll(() => run.evaluate((el) => [...el.querySelectorAll("[data-story]")].every((cell) => Number(getComputedStyle(cell).opacity) > 0.95)), {
      timeout: 6000,
    })
    .toBe(true);
});

test("report: switching category moves 'you' and swaps the diagnosis", async ({ page }) => {
  await open(page);
  await scrollTo(page, "#report");
  await page.getByRole("tab", { name: "Databases" }).click();
  const panel = page.locator("#report [role='tabpanel']");
  await expect(panel).toContainText("Rowstack");
  await expect(panel).toContainText("CLI login needs a browser");
  await expect(page.getByRole("tab", { name: "Databases" })).toHaveAttribute("aria-selected", "true");
});

test("reduced motion shows every story in its final state", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await scrollTo(page, "#problem ol");
  expect(await storyOpacity(page, "1 customer lost")).toBeGreaterThan(0.95);
});

test("@screenshot reduced-motion full page", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  // Let every reveal resolve, then capture the static, stacked page.
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 30));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: "screenshots/redesign/reduced-motion-1440.png", fullPage: true });
});
