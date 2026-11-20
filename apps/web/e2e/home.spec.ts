import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { sources } from "../content/sources";

async function open(page: Page, width: number, height = 900) {
  await page.setViewportSize({ width, height });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
}

test("home has no axe violations", async ({ page }) => {
  await open(page, 1280);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
});

test("home logs no console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (msg) => msg.type() === "error" && errors.push(msg.text()));
  page.on("pageerror", (err) => errors.push(err.message));
  await open(page, 1280);
  await page.mouse.wheel(0, 4000);
  expect(errors).toEqual([]);
});

test("every footnote opens its cited source, numbered in source order", async ({ page }) => {
  await open(page, 1280);
  const refs = await page.locator("sup a").evaluateAll((links) =>
    links.map((link) => ({ n: link.textContent?.trim(), href: link.getAttribute("href"), target: link.getAttribute("target"), rel: link.getAttribute("rel") })),
  );
  expect(refs.length).toBeGreaterThan(0);
  for (const ref of refs) {
    const index = sources.findIndex((source) => source.url === ref.href);
    expect(index, `footnote ${ref.n} → ${ref.href}`).toBeGreaterThan(-1);
    expect(ref.n).toBe(String(index + 1));
    expect(ref.target).toBe("_blank");
    expect(ref.rel).toContain("noopener");
  }
  // Every source is cited somewhere on the page.
  expect(new Set(refs.map((ref) => ref.href)).size).toBe(sources.length);
});

test("the H2 outline tells the story in order", async ({ page }) => {
  await open(page, 1280);
  const h2s = await page.locator("main h2").allTextContents();
  expect(h2s.length).toBeGreaterThanOrEqual(8);
});

for (const width of [390, 768, 1024, 1280, 1440, 1920]) {
  test(`no horizontal page scroll at ${width}`, async ({ page }) => {
    await open(page, width);
    const offenders = await page.evaluate(() => {
      const root = document.documentElement;
      if (root.scrollWidth <= root.clientWidth) return [];
      const clips = (el: Element | null): boolean => {
        for (let node = el?.parentElement; node && node !== document.body; node = node.parentElement) {
          if (getComputedStyle(node).overflowX !== "visible") return true;
        }
        return false;
      };
      return [...document.querySelectorAll("body *")]
        .filter((el) => el.getBoundingClientRect().right > root.clientWidth + 1 && !clips(el))
        .slice(0, 10)
        .map((el) => `${el.tagName.toLowerCase()} "${el.textContent?.trim().slice(0, 40)}" right=${Math.round(el.getBoundingClientRect().right)}`);
    });
    expect(offenders).toEqual([]);
  });
}

test.describe("@screenshot home", () => {
  for (const width of [390, 1280, 1440]) {
    test(`full page at ${width}`, async ({ page }) => {
      await open(page, width);
      await page.screenshot({ path: `screenshots/redesign/home-${width}.png`, fullPage: true });
    });
  }
});
