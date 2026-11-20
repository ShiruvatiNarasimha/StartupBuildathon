import { test } from "@playwright/test";

// Video forces its own worker, so this lives in its own file. Checkpoint artifact, not a check.
test.use({ video: { mode: "on", size: { width: 1440, height: 900 } }, viewport: { width: 1440, height: 900 } });

test("@screenshot scroll-through video", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(3000);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 160) {
    await page.mouse.wheel(0, 160);
    await page.waitForTimeout(110);
  }
  await page.waitForTimeout(800);
  const video = page.video();
  await page.close();
  await video?.saveAs("screenshots/redesign/scroll-through.webm");
});
