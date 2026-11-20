import { expect, test } from "@playwright/test";

test("home renders a single h1", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveCount(1);
});

test("agent routes resolve with the right content types", async ({ request }) => {
  const cases = [
    ["/index.md", "text/markdown"],
    ["/llms.txt", "text/plain"],
    ["/llms-full.txt", "text/plain"],
  ] as const;

  for (const [path, type] of cases) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    expect(res.headers()["content-type"], path).toContain(type);
  }
});
