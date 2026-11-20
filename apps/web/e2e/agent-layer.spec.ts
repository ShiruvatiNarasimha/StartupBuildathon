import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function open(page: Page, path = "/") {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
}

const agentToggle = (page: Page) => page.getByRole("radiogroup", { name: "Agent View" }).first().getByRole("radio", { name: "Agent" });
const humanToggle = (page: Page) => page.getByRole("radiogroup", { name: "Agent View" }).first().getByRole("radio", { name: "Human" });

test("markdown negotiation on / and the agent routes", async ({ request }) => {
  const md = await request.get("/", { headers: { Accept: "text/markdown" } });
  expect(md.headers()["content-type"]).toContain("text/markdown");
  expect(md.headers()["vary"]).toContain("Accept");
  const body = await md.text();
  expect(body.startsWith("# Opusgen")).toBe(true);

  const html = await request.get("/", { headers: { Accept: "text/html,*/*;q=0.8" } });
  expect(html.headers()["content-type"]).toContain("text/html");

  const index = await (await request.get("/index.md")).text();
  const full = await (await request.get("/llms-full.txt")).text();
  expect(full).toBe(index);
  expect(index).toBe(body);

  const llms = await (await request.get("/llms.txt")).text();
  expect(llms).toContain("(/index.md)");
  expect(llms).toContain("(/#pricing)");
  expect(llms).toContain("(/#faq)");
});

test("the Markdown carries every H2 on the page, in order", async ({ page, request }) => {
  await open(page);
  const h2s = (await page.locator("main h2").allTextContents()).map((t) => t.replace(/\s+/g, " ").trim());
  const md = await (await request.get("/index.md")).text();
  let from = 0;
  for (const h2 of h2s) {
    const at = md.indexOf(h2, from);
    expect(at, h2).toBeGreaterThan(-1);
    from = at;
  }
});

test("Agent View toggles, keeps scroll position, and syncs the URL", async ({ page }) => {
  await open(page);
  await page.locator("#pricing").evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
  await page.waitForTimeout(300);

  await agentToggle(page).click();
  await expect(page.getByText("This is what an AI agent reads on our site.")).toBeVisible();
  await expect(page).toHaveURL(/\?view=agent$/);
  await expect(page.getByRole("status").filter({ hasText: "Agent View on" })).toBeAttached();
  const mdTop = await page.locator("#md-pricing").evaluate((el) => el.getBoundingClientRect().top);
  expect(mdTop).toBeGreaterThan(0);
  expect(mdTop).toBeLessThan(200);

  await humanToggle(page).click();
  await expect(page.locator("#pricing")).toBeVisible();
  await expect(page).not.toHaveURL(/view=agent/);
  // Sections mounting for the first time may load their code a beat later; the view keeps the
  // target anchored while they settle.
  const htmlTop = () => page.locator("#pricing").evaluate((el) => el.getBoundingClientRect().top);
  await expect.poll(htmlTop, { timeout: 3000 }).toBeGreaterThan(0);
  await expect.poll(htmlTop, { timeout: 3000 }).toBeLessThan(200);
});

test("a shared ?view=agent link opens in Agent View, server-rendered", async ({ page, request }) => {
  const html = await (await request.get("/?view=agent")).text();
  expect(html).toContain("This is what an AI agent reads on our site.");
  await open(page, "/?view=agent");
  await expect(agentToggle(page)).toBeChecked();
});

test("Agent View has no axe violations", async ({ page }) => {
  await open(page, "/?view=agent");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
});

test("@screenshot agent view", async ({ page }) => {
  await open(page, "/?view=agent");
  await page.screenshot({ path: "screenshots/phase-5/agent-view-1440.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "screenshots/phase-5/agent-view-390.png" });
});
