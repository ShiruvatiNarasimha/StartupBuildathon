import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const OUT = "screenshots/phase-2";

async function open(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/dev/ui");
  await page.evaluate(() => document.fonts.ready);
}

test("dev/ui has no axe violations", async ({ page }) => {
  await open(page, 1280);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
});

test("dev/ui logs no console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (msg) => msg.type() === "error" && errors.push(msg.text()));
  page.on("pageerror", (err) => errors.push(err.message));
  await open(page, 1280);
  await page.getByRole("tab", { name: "Auth" }).first().click();
  await page.getByRole("button", { name: "Do you see my users' prompts?" }).click();
  expect(errors).toEqual([]);
});

test.describe("@screenshot dev/ui", () => {
  for (const width of [390, 1280]) {
    test(`full page at ${width}`, async ({ page }) => {
      await open(page, width);
      await page.screenshot({ path: `${OUT}/dev-ui-${width}.png`, fullPage: true });
    });
  }

  test("interaction states", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page, 1280);

    for (const theme of ["paper", "ink"]) {
      const primary = page.locator(`[data-demo="${theme}-primary"]`);
      const row = primary.locator("xpath=..");

      await primary.hover();
      await row.screenshot({ path: `${OUT}/${theme}-button-hover.png` });

      // Keyboard focus, so :focus-visible matches: focus the link before the button, then Tab.
      await page.mouse.move(0, 0);
      await page.locator(`section[aria-label="${theme} surface"] a[href="#top"]`).first().focus();
      await page.keyboard.press("Tab");
      await expect(primary).toBeFocused();
      await row.screenshot({ path: `${OUT}/${theme}-button-focus.png` });

      const card = page.locator(`[data-demo="${theme}-card"]`);
      await card.hover();
      await card.locator("xpath=..").screenshot({ path: `${OUT}/${theme}-card-hover.png` });
    }

    await page.getByRole("tab", { name: "Auth" }).first().click();
    await page.getByRole("tab", { name: "Auth" }).first().locator("xpath=../..").screenshot({ path: `${OUT}/tabs-switched.png` });

    const copy = page.getByRole("button", { name: "Copy code" }).first();
    await copy.click();
    await expect(page.getByRole("status").filter({ hasText: "Copied" }).first()).toBeAttached();
    await copy.locator("xpath=../..").screenshot({ path: `${OUT}/code-copied.png` });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('[data-demo="sheet-trigger"]').click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/sheet-open-390.png` });
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  });
});
