import { expect, test } from "@playwright/test";

test("head metadata, Markdown alternate, and JSON-LD", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Opusgen · Analytics for software whose users are AI agents");

  const description = await page.locator('meta[name="description"]').getAttribute("content");
  expect(description?.length).toBeLessThanOrEqual(155);

  // Next renders the "/" canonical as the bare origin.
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https?:\/\/[^/]+\/?$/);
  await expect(page.locator('link[rel="alternate"][type="text/markdown"]')).toHaveAttribute("href", /\/index\.md$/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /opengraph-image/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  await expect(page.locator("h1")).toHaveCount(1);

  const jsonLd = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
  const types = jsonLd["@graph"].map((node: { "@type": string }) => node["@type"]);
  expect(types).toEqual(["Organization", "SoftwareApplication"]);
  // No fake social proof in structured data either.
  expect(JSON.stringify(jsonLd)).not.toMatch(/aggregateRating|review/i);
});

test("robots, sitemap, and OG image", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/User-Agent: GPTBot/i);
  expect(robots).toMatch(/User-Agent: ClaudeBot/i);
  expect(robots).toMatch(/Disallow: \/dev\//);
  expect(robots).toMatch(/Sitemap: .*\/sitemap\.xml/);

  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const path of ["/</loc>", "/index.md</loc>", "/llms.txt</loc>"]) expect(sitemap).toContain(path);
  expect(sitemap).not.toContain("/dev/ui");

  const og = await request.get("/opengraph-image");
  expect(og.headers()["content-type"]).toBe("image/png");
  const bytes = await og.body();
  // PNG width and height live at bytes 16–23 of the IHDR chunk.
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
});

test("dev routes are not indexable", async ({ page }) => {
  await page.goto("/dev/ui");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});
